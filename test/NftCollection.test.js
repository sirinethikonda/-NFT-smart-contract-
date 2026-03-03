const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NftCollection", function () {
    let NftCollection;
    let nftCollection;
    let owner;
    let addr1;
    let addr2;
    let addrs;

    const name = "MyNFT";
    const symbol = "MNFT";
    const maxSupply = 10;

    beforeEach(async function () {
        NftCollection = await ethers.getContractFactory("NftCollection");
        [owner, addr1, addr2, ...addrs] = await ethers.getSigners();
        nftCollection = await NftCollection.deploy(name, symbol, maxSupply, owner.address);
        // await nftCollection.waitForDeployment();
    });

    describe("Deployment & Configuration", function () {
        it("Should set the right owner", async function () {
            expect(await nftCollection.owner()).to.equal(owner.address);
        });

        it("Should set the correct name, symbol, and maxSupply", async function () {
            expect(await nftCollection.name()).to.equal(name);
            expect(await nftCollection.symbol()).to.equal(symbol);
            expect(await nftCollection.maxSupply()).to.equal(maxSupply);
        });

        it("Should start with 0 total supply", async function () {
            expect(await nftCollection.totalSupply()).to.equal(0);
        });
    });

    describe("Minting", function () {
        it("Should allow owner to mint and increment total supply", async function () {
            await expect(nftCollection.safeMint(addr1.address))
                .to.emit(nftCollection, "Transfer")
                .withArgs(ethers.ZeroAddress, addr1.address, 0);

            expect(await nftCollection.totalSupply()).to.equal(1);
            expect(await nftCollection.balanceOf(addr1.address)).to.equal(1);
            expect(await nftCollection.ownerOf(0)).to.equal(addr1.address);
        });

        it("Should revert when non-owner tries to mint", async function () {
            await expect(
                nftCollection.connect(addr1).safeMint(addr2.address)
            ).to.be.revertedWithCustomError(nftCollection, "OwnableUnauthorizedAccount")
                .withArgs(addr1.address);
        });

        it("Should revert when max supply is reached", async function () {
            const SmallNft = await ethers.getContractFactory("NftCollection");
            const smallNft = await SmallNft.deploy(name, symbol, 2, owner.address);

            await smallNft.safeMint(addr1.address);
            await smallNft.safeMint(addr2.address);

            await expect(smallNft.safeMint(owner.address)).to.be.revertedWith(
                "NftCollection: max supply reached"
            );
        });

        it("Should revert if minting to zero address", async function () {
            await expect(
                nftCollection.safeMint(ethers.ZeroAddress)
            ).to.be.revertedWithCustomError(nftCollection, "ERC721InvalidReceiver");
        });
    });

    describe("Pausable", function () {
        it("Should allow owner to pause and unpause", async function () {
            await expect(nftCollection.pause())
                .to.emit(nftCollection, "Paused")
                .withArgs(owner.address);

            await expect(nftCollection.safeMint(addr1.address))
                .to.be.revertedWithCustomError(nftCollection, "EnforcedPause");

            await expect(nftCollection.unpause())
                .to.emit(nftCollection, "Unpaused")
                .withArgs(owner.address);

            await expect(nftCollection.safeMint(addr1.address)).to.not.be.reverted;
        });

        it("Should prevent transfers when paused", async function () {
            await nftCollection.safeMint(addr1.address);
            await nftCollection.pause();

            await expect(
                nftCollection.connect(addr1).transferFrom(addr1.address, addr2.address, 0)
            ).to.be.revertedWithCustomError(nftCollection, "EnforcedPause");
        });
    });

    describe("Transfers & Balance", function () {
        beforeEach(async function () {
            await nftCollection.safeMint(addr1.address);
            await nftCollection.safeMint(addr2.address);
        });

        it("Should transfer tokens between accounts", async function () {
            await expect(nftCollection.connect(addr1).transferFrom(addr1.address, addr2.address, 0))
                .to.emit(nftCollection, "Transfer")
                .withArgs(addr1.address, addr2.address, 0);

            expect(await nftCollection.balanceOf(addr1.address)).to.equal(0);
            expect(await nftCollection.balanceOf(addr2.address)).to.equal(2);
            expect(await nftCollection.ownerOf(0)).to.equal(addr2.address);
        });

        it("Should fail if sender doesn't own the token", async function () {
            await expect(
                nftCollection.connect(addr1).transferFrom(addr1.address, addr2.address, 1)
            ).to.be.revertedWithCustomError(nftCollection, "ERC721InsufficientApproval");
        });

        it("Should measure gas usage for mint and transfer", async function () {
            const mintTx = await nftCollection.safeMint(addrs[0].address);
            const mintReceipt = await mintTx.wait();
            expect(mintReceipt.gasUsed).to.be.lessThan(200000n, "Mint gas too high: " + mintReceipt.gasUsed);

            const transferTx = await nftCollection.connect(addrs[0]).transferFrom(addrs[0].address, addrs[1].address, 2);
            const transferReceipt = await transferTx.wait();
            expect(transferReceipt.gasUsed).to.be.lessThan(100000n, "Transfer gas too high: " + transferReceipt.gasUsed);
        });
    });

    describe("Approvals", function () {
        beforeEach(async function () {
            await nftCollection.safeMint(addr1.address);
            await nftCollection.safeMint(addr1.address);
        });

        it("Should allow owner to approve another address to transfer", async function () {
            await expect(nftCollection.connect(addr1).approve(addr2.address, 0))
                .to.emit(nftCollection, "Approval")
                .withArgs(addr1.address, addr2.address, 0);

            expect(await nftCollection.getApproved(0)).to.equal(addr2.address);

            await nftCollection.connect(addr2).transferFrom(addr1.address, addr2.address, 0);
            expect(await nftCollection.ownerOf(0)).to.equal(addr2.address);
        });

        it("Should allow setting operator approval for all", async function () {
            await expect(nftCollection.connect(addr1).setApprovalForAll(addr2.address, true))
                .to.emit(nftCollection, "ApprovalForAll")
                .withArgs(addr1.address, addr2.address, true);

            expect(await nftCollection.isApprovedForAll(addr1.address, addr2.address)).to.equal(true);

            await nftCollection.connect(addr2).transferFrom(addr1.address, addr2.address, 0);
            await nftCollection.connect(addr2).transferFrom(addr1.address, addr2.address, 1);

            expect(await nftCollection.balanceOf(addr2.address)).to.equal(2);
        });

        it("Should revert transfer if not approved or owner", async function () {
            await expect(
                nftCollection.connect(addr2).transferFrom(addr1.address, addr2.address, 0)
            ).to.be.revertedWithCustomError(nftCollection, "ERC721InsufficientApproval");
        });
    });

    describe("Metadata", function () {
        it("Should construct tokenURI correctly", async function () {
            const baseURI = "https://example.com/api/token/";
            await nftCollection.setBaseURI(baseURI);
            await nftCollection.safeMint(addr1.address);

            expect(await nftCollection.tokenURI(0)).to.equal(baseURI + "0");
        });

        it("Should revert tokenURI for non-existent token", async function () {
            await expect(nftCollection.tokenURI(99)).to.be.revertedWithCustomError(nftCollection, "ERC721NonexistentToken");
        });
    });
});
