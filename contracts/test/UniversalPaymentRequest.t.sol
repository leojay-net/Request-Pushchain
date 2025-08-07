// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Test.sol";
import "forge-std/console.sol";
import "../src/UniversalPaymentRequest.sol";
import "openzeppelin-contracts/contracts/token/ERC20/ERC20.sol";

// Mock UEA Factory for testing
contract MockUEAFactory {
    mapping(address => UniversalAccountId) public mockAccounts;
    mapping(address => bool) public mockIsUEA;
    
    function setMockAccount(
        address addr, 
        string memory chainNamespace, 
        string memory chainId, 
        bytes memory owner, 
        bool isUEA
    ) external {
        mockAccounts[addr] = UniversalAccountId({
            chainNamespace: chainNamespace,
            chainId: chainId,
            owner: owner
        });
        mockIsUEA[addr] = isUEA;
    }
    
    function getOriginForUEA(address addr) external view returns (UniversalAccountId memory account, bool isUEA) {
        return (mockAccounts[addr], mockIsUEA[addr]);
    }
    
    // Add a fallback to handle cases where account data is not set
    function setDefaultAccount(address addr) external {
        if (bytes(mockAccounts[addr].chainNamespace).length == 0) {
            mockAccounts[addr] = UniversalAccountId({
                chainNamespace: "",
                chainId: "",
                owner: abi.encodePacked(addr)
            });
            mockIsUEA[addr] = false;
        }
    }
}

// Mock ERC20 token for testing
contract MockToken is ERC20 {
    constructor(string memory name, string memory symbol) ERC20(name, symbol) {
        _mint(msg.sender, 1000000 * 10**18); // Mint 1M tokens to deployer
    }
    
    function mint(address to, uint256 amount) external {
        _mint(to, amount);
    }
}

contract UniversalPaymentRequestTest is Test {
    UniversalPaymentRequest public paymentContract;
    MockUEAFactory public mockFactory;
    MockToken public mockToken;
    
    address public owner;
    address public ethUser;
    address public solUser;
    address public pushUser;
    address public paymentProcessor;
    
    // Test constants
    uint256 public constant TEST_AMOUNT = 100e18;
    string public constant TEST_DESCRIPTION = "Test payment request";
    
    event UniversalRequestCreated(
        uint256 indexed requestId,
        address indexed requester,
        string requesterChain,
        address indexed payer,
        string payerChain,
        address tokenAddress,
        uint256 amount,
        string description,
        uint256 dueDate,
        bool crossChain
    );
    
    event UniversalRequestPaid(
        uint256 indexed requestId,
        address indexed payer,
        string paymentReference,
        string payerOriginChain
    );
    
    function setUp() public {
        owner = address(this);
        ethUser = makeAddr("ethUser");
        solUser = makeAddr("solUser");
        pushUser = makeAddr("pushUser");
        paymentProcessor = makeAddr("paymentProcessor");
        
        // Deploy contracts
        paymentContract = new UniversalPaymentRequest();
        mockToken = new MockToken("Test Token", "TEST");
        
        // Deploy and setup mock UEA factory
        mockFactory = new MockUEAFactory();
        
        // Setup mock accounts for different chains
        mockFactory.setMockAccount(
            ethUser,
            "eip155",
            "11155111",
            abi.encodePacked(ethUser),
            true
        );
        
        mockFactory.setMockAccount(
            solUser,
            "solana",
            "EtWTRABZaYq6iMfeYKouRu166VU2xqa1",
            abi.encodePacked(solUser),
            true
        );
        
        mockFactory.setMockAccount(
            pushUser,
            "push",
            "1",
            abi.encodePacked(pushUser),
            false
        );
        
        // Fund accounts
        vm.deal(ethUser, 10 ether);
        vm.deal(solUser, 10 ether);
        vm.deal(pushUser, 10 ether);
        vm.deal(address(paymentContract), 1 ether);
        
        // Give extra funding for tests that need higher amounts
        vm.deal(ethUser, 1000 ether);
        vm.deal(solUser, 1000 ether);
        
        // Mint tokens to users
        mockToken.mint(ethUser, 1000e18);
        mockToken.mint(solUser, 1000e18);
        mockToken.mint(pushUser, 1000e18);
        
        // Setup payment contract
        paymentContract.setPaymentProcessor(paymentProcessor, true);
        paymentContract.setSupportedToken(address(mockToken), true);
        
        // Mock the UEA factory address (this is a hack for testing)
        // In a real deployment, this would be the actual UEA factory address
        
        // First deploy the mock factory normally, then copy its code and data
        vm.etch(
            0x00000000000000000000000000000000000000eA,
            address(mockFactory).code
        );
        
        // Now call the mock setup functions on the target address
        MockUEAFactory targetFactory = MockUEAFactory(0x00000000000000000000000000000000000000eA);
        
        targetFactory.setMockAccount(
            ethUser,
            "eip155",
            "11155111",
            abi.encodePacked(ethUser),
            true
        );
        
        targetFactory.setMockAccount(
            solUser,
            "solana",
            "EtWTRABZaYq6iMfeYKouRu166VU2xqa1",
            abi.encodePacked(solUser),
            true
        );
        
        targetFactory.setMockAccount(
            pushUser,
            "push",
            "1",
            abi.encodePacked(pushUser),
            false
        );
    }
    
    function testCreateUniversalRequest() public {
        vm.startPrank(ethUser);
        
        uint256 dueDate = block.timestamp + 1 days;
        
        vm.expectEmit(true, true, true, true);
        emit UniversalRequestCreated(
            1,
            ethUser,
            "Ethereum Sepolia",
            solUser,
            "Solana Devnet",
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            dueDate,
            true
        );
        
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0), // Native token
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            dueDate,
            "Solana Devnet"
        );
        
        vm.stopPrank();
        
        assertEq(requestId, 1);
        
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertEq(request.requester, ethUser);
        assertEq(request.payer, solUser);
        assertEq(request.amount, TEST_AMOUNT);
        assertEq(uint8(request.status), uint8(UniversalPaymentRequest.RequestStatus.Pending));
        assertTrue(request.crossChain);
        assertEq(request.requesterChain, "Ethereum Sepolia");
        assertEq(request.payerChain, "Solana Devnet");
    }
    
    function testCreateSameChainRequest() public {
        vm.startPrank(ethUser);
        
        uint256 requestId = paymentContract.createUniversalRequest(
            pushUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            "" // No preferred chain - should default to requester's chain
        );
        
        vm.stopPrank();
        
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertFalse(request.crossChain);
        assertEq(request.requesterChain, "Ethereum Sepolia");
        assertEq(request.payerChain, "Ethereum Sepolia");
    }
    
    function testSettlePaymentWithNativeToken() public {
        // Create request
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            "Solana Devnet"
        );
        
        // Check initial balances
        uint256 ethUserInitialBalance = ethUser.balance;
        uint256 solUserInitialBalance = solUser.balance;
        
        // Settle payment
        vm.startPrank(solUser);
        
        vm.expectEmit(true, true, true, true);
        emit UniversalRequestPaid(requestId, solUser, "sol-tx-hash-123", "Solana Devnet");
        
        paymentContract.settlePayment{value: TEST_AMOUNT}(requestId, "sol-tx-hash-123");
        vm.stopPrank();
        
        // Verify payment settlement
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertEq(uint8(request.status), uint8(UniversalPaymentRequest.RequestStatus.Paid));
        assertEq(request.paymentReference, "sol-tx-hash-123");
        
        // Check balances after settlement
        assertEq(ethUser.balance, ethUserInitialBalance + TEST_AMOUNT);
        assertEq(solUser.balance, solUserInitialBalance - TEST_AMOUNT);
        
        // Check chain statistics
        UniversalPaymentRequest.ChainStats memory stats = paymentContract.getChainStats("Solana Devnet");
        assertEq(stats.requestsPaid, 1);
        assertEq(stats.totalVolume, TEST_AMOUNT);
    }
    
    function testSettlePaymentWithERC20Token() public {
        // Create request for ERC20 token
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(mockToken),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            "Solana Devnet"
        );
        
        // Approve token spending
        vm.prank(solUser);
        mockToken.approve(address(paymentContract), TEST_AMOUNT);
        
        uint256 ethUserTokenBalance = mockToken.balanceOf(ethUser);
        uint256 solUserTokenBalance = mockToken.balanceOf(solUser);
        
        // Settle payment
        vm.prank(solUser);
        paymentContract.settlePayment(requestId, "sol-erc20-tx-123");
        
        // Verify token transfer
        assertEq(mockToken.balanceOf(ethUser), ethUserTokenBalance + TEST_AMOUNT);
        assertEq(mockToken.balanceOf(solUser), solUserTokenBalance - TEST_AMOUNT);
        
        // Verify request status
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertEq(uint8(request.status), uint8(UniversalPaymentRequest.RequestStatus.Paid));
    }
    
    function testExternalPaymentConfirmation() public {
        // Create request
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            "Solana Devnet"
        );
        
        // Confirm external payment via payment processor
        vm.prank(paymentProcessor);
        paymentContract.confirmExternalPayment(requestId, "external-payment-ref-456");
        
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertEq(uint8(request.status), uint8(UniversalPaymentRequest.RequestStatus.Paid));
        assertEq(request.paymentReference, "external-payment-ref-456");
    }
    
    function testCancelRequest() public {
        // Create request
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            "Solana Devnet"
        );
        
        // Cancel request
        vm.prank(ethUser);
        paymentContract.cancelRequest(requestId);
        
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertEq(uint8(request.status), uint8(UniversalPaymentRequest.RequestStatus.Cancelled));
    }
    
    function testRequestExpiration() public {
        uint256 dueDate = block.timestamp + 1 hours;
        
        // Create request with due date
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            dueDate,
            "Solana Devnet"
        );
        
        // Fast forward time past due date
        vm.warp(dueDate + 1);
        
        // Mark as expired
        paymentContract.markExpired(requestId);
        
        UniversalPaymentRequest.PaymentRequest memory request = paymentContract.getPaymentRequest(requestId);
        assertEq(uint8(request.status), uint8(UniversalPaymentRequest.RequestStatus.Expired));
    }
    
    function testGetCallerOrigin() public {
        // Test Ethereum user origin
        vm.prank(ethUser);
        (UniversalAccountId memory account, bool isUEA, string memory chainName) = paymentContract.getCallerOrigin();
        
        assertEq(account.chainNamespace, "eip155");
        assertEq(account.chainId, "11155111");
        assertTrue(isUEA);
        assertEq(chainName, "Ethereum Sepolia");
        
        // Test Push Chain user origin
        vm.prank(pushUser);
        (account, isUEA, chainName) = paymentContract.getCallerOrigin();
        
        assertEq(account.chainNamespace, "push");
        assertEq(account.chainId, "1");
        assertFalse(isUEA);
        assertEq(chainName, "Push Chain");
        
        // Test Solana user origin
        vm.prank(solUser);
        (account, isUEA, chainName) = paymentContract.getCallerOrigin();
        
        assertEq(account.chainNamespace, "solana");
        assertEq(account.chainId, "EtWTRABZaYq6iMfeYKouRu166VU2xqa1");
        assertTrue(isUEA);
        assertEq(chainName, "Solana Devnet");
    }
    
    function testChainStatistics() public {
        // Create requests from different chains
        vm.prank(ethUser);
        uint256 ethRequestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            "Solana Devnet"
        );
        
        vm.prank(solUser);
        uint256 solRequestId = paymentContract.createUniversalRequest(
            ethUser,
            address(0),
            TEST_AMOUNT * 2,
            TEST_DESCRIPTION,
            0,
            "Ethereum Sepolia"
        );
        
        // Check creation stats
        UniversalPaymentRequest.ChainStats memory ethStats = paymentContract.getChainStats("Ethereum Sepolia");
        UniversalPaymentRequest.ChainStats memory solStats = paymentContract.getChainStats("Solana Devnet");
        
        assertEq(ethStats.requestsCreated, 1);
        assertEq(solStats.requestsCreated, 1);
        
        // Settle payments
        vm.prank(solUser);
        paymentContract.settlePayment{value: TEST_AMOUNT}(ethRequestId, "settlement-1");
        
        vm.prank(ethUser);
        paymentContract.settlePayment{value: TEST_AMOUNT * 2}(solRequestId, "settlement-2");
        
        // Check updated stats
        ethStats = paymentContract.getChainStats("Ethereum Sepolia");
        solStats = paymentContract.getChainStats("Solana Devnet");
        
        assertEq(ethStats.requestsPaid, 1);
        assertEq(ethStats.totalVolume, TEST_AMOUNT * 2);
        assertEq(solStats.requestsPaid, 1);
        assertEq(solStats.totalVolume, TEST_AMOUNT);
    }
    
    function testUserRequestsAndPayments() public {
        // Create multiple requests
        vm.startPrank(ethUser);
        uint256 request1 = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            "Request 1",
            0,
            ""
        );
        
        uint256 request2 = paymentContract.createUniversalRequest(
            pushUser,
            address(0),
            TEST_AMOUNT * 2,
            "Request 2",
            0,
            ""
        );
        vm.stopPrank();
        
        // Check user requests
        uint256[] memory ethUserRequests = paymentContract.getUserRequests(ethUser);
        assertEq(ethUserRequests.length, 2);
        assertEq(ethUserRequests[0], request1);
        assertEq(ethUserRequests[1], request2);
        
        // Check user payments
        uint256[] memory solUserPayments = paymentContract.getUserPayments(solUser);
        uint256[] memory pushUserPayments = paymentContract.getUserPayments(pushUser);
        
        assertEq(solUserPayments.length, 1);
        assertEq(solUserPayments[0], request1);
        assertEq(pushUserPayments.length, 1);
        assertEq(pushUserPayments[0], request2);
    }
    
    function testAdminFunctions() public {
        address newProcessor = makeAddr("newProcessor");
        address newToken = makeAddr("newToken");
        
        // Test payment processor management
        paymentContract.setPaymentProcessor(newProcessor, true);
        assertTrue(paymentContract.paymentProcessors(newProcessor));
        
        paymentContract.setPaymentProcessor(newProcessor, false);
        assertFalse(paymentContract.paymentProcessors(newProcessor));
        
        // Test token support management
        paymentContract.setSupportedToken(newToken, true);
        assertTrue(paymentContract.supportedTokens(newToken));
        
        paymentContract.setSupportedToken(newToken, false);
        assertFalse(paymentContract.supportedTokens(newToken));
        
        // Test chain support management
        bytes32 newChainHash = keccak256(abi.encodePacked("test", "chain"));
        paymentContract.setSupportedChain(newChainHash, "Test Chain", true);
        assertTrue(paymentContract.supportedChains(newChainHash));
    }
    
    function testPauseUnpause() public {
        // Test pause functionality
        paymentContract.pause();
        
        vm.expectRevert(abi.encodeWithSignature("EnforcedPause()"));
        vm.prank(ethUser);
        paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
        
        // Test unpause functionality
        paymentContract.unpause();
        
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
        
        assertEq(requestId, 1);
    }
    
    function testEmergencyWithdraw() public {
        // Send some ETH to contract
        vm.deal(address(paymentContract), 5 ether);
        
        // Send some tokens to contract
        mockToken.transfer(address(paymentContract), 1000e18);
        
        uint256 ownerEthBefore = address(this).balance;
        uint256 ownerTokenBefore = mockToken.balanceOf(address(this));
        
        // Emergency withdraw ETH
        paymentContract.emergencyWithdraw(address(0), 2 ether);
        assertEq(address(this).balance, ownerEthBefore + 2 ether);
        
        // Emergency withdraw tokens
        paymentContract.emergencyWithdraw(address(mockToken), 500e18);
        assertEq(mockToken.balanceOf(address(this)), ownerTokenBefore + 500e18);
    }
    
    // Required to receive ETH from emergency withdraw
    receive() external payable {}
    
    // Test failure cases
    function test_RevertWhen_CreateRequestZeroAmount() public {
        vm.prank(ethUser);
        vm.expectRevert("Amount must be greater than 0");
        paymentContract.createUniversalRequest(
            solUser,
            address(0),
            0, // Zero amount should fail
            TEST_DESCRIPTION,
            0,
            ""
        );
    }
    
    function test_RevertWhen_CreateRequestSelfPay() public {
        vm.prank(ethUser);
        vm.expectRevert("Cannot create request for yourself");
        paymentContract.createUniversalRequest(
            ethUser, // Same as requester
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
    }
    
    function test_RevertWhen_SettleExpiredRequest() public {
        uint256 dueDate = block.timestamp + 1 hours;
        
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            dueDate,
            ""
        );
        
        // Fast forward past due date
        vm.warp(dueDate + 1);
        
        // Try to settle expired request
        vm.prank(solUser);
        vm.expectRevert("Request has expired");
        paymentContract.settlePayment{value: TEST_AMOUNT}(requestId, "too-late");
    }
    
    function test_RevertWhen_UnauthorizedCancel() public {
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
        
        // Try to cancel from wrong account
        vm.prank(solUser);
        vm.expectRevert("Only requester can perform this action");
        paymentContract.cancelRequest(requestId);
    }
    
    function test_RevertWhen_UnauthorizedPaymentProcessor() public {
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
        
        // Try to confirm payment from unauthorized account
        vm.prank(ethUser);
        vm.expectRevert("Only authorized payment processor");
        paymentContract.confirmExternalPayment(requestId, "unauthorized");
    }
    
    function test_RevertWhen_UnsupportedToken() public {
        address unsupportedToken = makeAddr("unsupportedToken");
        
        vm.prank(ethUser);
        vm.expectRevert("Token not supported");
        paymentContract.createUniversalRequest(
            solUser,
            unsupportedToken,
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
    }
    
    function test_RevertWhen_InsufficientNativePayment() public {
        vm.prank(ethUser);
        uint256 requestId = paymentContract.createUniversalRequest(
            solUser,
            address(0),
            TEST_AMOUNT,
            TEST_DESCRIPTION,
            0,
            ""
        );
        
        // Try to pay less than required
        vm.prank(solUser);
        vm.expectRevert("Insufficient payment amount");
        paymentContract.settlePayment{value: TEST_AMOUNT - 1}(requestId, "insufficient");
    }
}