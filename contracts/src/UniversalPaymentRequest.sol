// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "openzeppelin-contracts/contracts/access/Ownable.sol";
import "openzeppelin-contracts/contracts/utils/Pausable.sol";
import "openzeppelin-contracts/contracts/utils/ReentrancyGuard.sol";
import "openzeppelin-contracts/contracts/token/ERC20/IERC20.sol";
import "openzeppelin-contracts/contracts/token/ERC20/utils/SafeERC20.sol";

// Universal Account ID Struct and IUEAFactory Interface
struct UniversalAccountId {
    string chainNamespace;
    string chainId;
    bytes owner;
}

interface IUEAFactory {
    function getOriginForUEA(address addr) external view returns (UniversalAccountId memory account, bool isUEA);
}

/**
 * @title UniversalPaymentRequest
 * @dev A universal contract that allows users from any supported chain to create and settle payment requests
 */
contract UniversalPaymentRequest is Ownable, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;
    
    // Supported chain identifiers (chainNamespace + chainId)
    bytes32 public constant ETHEREUM_SEPOLIA = keccak256(abi.encodePacked("eip155", "11155111"));
    bytes32 public constant SOLANA_DEVNET = keccak256(abi.encodePacked("solana", "EtWTRABZaYq6iMfeYKouRu166VU2xqa1"));
    bytes32 public constant PUSH_CHAIN = keccak256(abi.encodePacked("push", "1"));
    
    struct PaymentRequest {
        uint256 id;
        address requester;
        string requesterChain; // Original chain of requester
        address payer;
        string payerChain; // Chain where payer should pay from
        address tokenAddress; // Token contract address (address(0) for native tokens)
        uint256 amount;
        string description;
        uint256 createdAt;
        uint256 dueDate;
        RequestStatus status;
        string paymentReference;
        bool crossChain; // True if requester and payer are from different chains
        bool exists;
    }
    
    enum RequestStatus {
        Pending,
        Paid,
        Cancelled,
        Expired
    }
    
    // Chain-specific counters for analytics
    struct ChainStats {
        uint256 requestsCreated;
        uint256 requestsPaid;
        uint256 totalVolume;
    }
    
    // State variables
    uint256 private _requestCounter;
    mapping(uint256 => PaymentRequest) public paymentRequests;
    mapping(address => uint256[]) public userRequests; // requests created by user
    mapping(address => uint256[]) public userPayments; // requests user needs to pay
    mapping(string => ChainStats) public chainStats; // statistics per chain
    
    // Authorized payment processors and supported tokens
    mapping(address => bool) public paymentProcessors;
    mapping(address => bool) public supportedTokens;
    
    // Chain support
    mapping(bytes32 => bool) public supportedChains;
    mapping(bytes32 => string) public chainNames;
    
    // Events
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
    
    event RequestCancelled(uint256 indexed requestId, address indexed requester);
    event RequestExpired(uint256 indexed requestId);
    event PaymentProcessorUpdated(address indexed processor, bool status);
    event TokenSupportUpdated(address indexed token, bool supported);
    event ChainSupportUpdated(bytes32 indexed chainHash, string chainName, bool supported);
    
    // Modifiers
    modifier requestExists(uint256 _requestId) {
        require(paymentRequests[_requestId].exists, "Request does not exist");
        _;
    }
    
    modifier onlyRequester(uint256 _requestId) {
        require(paymentRequests[_requestId].requester == msg.sender, "Only requester can perform this action");
        _;
    }
    
    modifier onlyPaymentProcessor() {
        require(paymentProcessors[msg.sender], "Only authorized payment processor");
        _;
    }
    
    modifier requestPending(uint256 _requestId) {
        require(paymentRequests[_requestId].status == RequestStatus.Pending, "Request is not pending");
        _;
    }
    
    constructor() Ownable(msg.sender) {
        _requestCounter = 0;
        
        // Initialize supported chains
        supportedChains[ETHEREUM_SEPOLIA] = true;
        supportedChains[SOLANA_DEVNET] = true;
        supportedChains[PUSH_CHAIN] = true;
        
        chainNames[ETHEREUM_SEPOLIA] = "Ethereum Sepolia";
        chainNames[SOLANA_DEVNET] = "Solana Devnet";
        chainNames[PUSH_CHAIN] = "Push Chain";
        
        // Support native token by default
        supportedTokens[address(0)] = true;
    }
    
    /**
     * @dev Create a universal payment request that can be paid from any supported chain
     * @param _payer Address of the person who should pay
     * @param _tokenAddress Token contract address (address(0) for native tokens)
     * @param _amount Amount to be paid
     * @param _description Description of the payment request
     * @param _dueDate Due date timestamp (0 for no due date)
     * @param _preferredPayerChain Preferred chain for payer to pay from (empty string for any)
     */
    function createUniversalRequest(
        address _payer,
        address _tokenAddress,
        uint256 _amount,
        string memory _description,
        uint256 _dueDate,
        string memory _preferredPayerChain
    ) external whenNotPaused returns (uint256) {
        require(_payer != address(0), "Payer cannot be zero address");
        require(_payer != msg.sender, "Cannot create request for yourself");
        require(_amount > 0, "Amount must be greater than 0");
        require(bytes(_description).length > 0, "Description cannot be empty");
        require(_dueDate == 0 || _dueDate > block.timestamp, "Due date must be in the future");
        require(supportedTokens[_tokenAddress], "Token not supported");
        
        // Get requester's origin chain info
        (UniversalAccountId memory requesterAccount, bool requesterIsUEA) =
            IUEAFactory(0x00000000000000000000000000000000000000eA).getOriginForUEA(msg.sender);
        
        string memory requesterChainName = _getChainName(requesterAccount, requesterIsUEA);
        
        _requestCounter++;
        uint256 requestId = _requestCounter;
        
        // Determine if this will be a cross-chain request
        bool crossChain = bytes(_preferredPayerChain).length > 0 && 
                         keccak256(abi.encodePacked(_preferredPayerChain)) != 
                         keccak256(abi.encodePacked(requesterChainName));
        
        paymentRequests[requestId] = PaymentRequest({
            id: requestId,
            requester: msg.sender,
            requesterChain: requesterChainName,
            payer: _payer,
            payerChain: bytes(_preferredPayerChain).length > 0 ? _preferredPayerChain : requesterChainName,
            tokenAddress: _tokenAddress,
            amount: _amount,
            description: _description,
            createdAt: block.timestamp,
            dueDate: _dueDate,
            status: RequestStatus.Pending,
            paymentReference: "",
            crossChain: crossChain,
            exists: true
        });
        
        userRequests[msg.sender].push(requestId);
        userPayments[_payer].push(requestId);
        
        // Update chain statistics
        chainStats[requesterChainName].requestsCreated++;
        
        emit UniversalRequestCreated(
            requestId,
            msg.sender,
            requesterChainName,
            _payer,
            bytes(_preferredPayerChain).length > 0 ? _preferredPayerChain : requesterChainName,
            _tokenAddress,
            _amount,
            _description,
            _dueDate,
            crossChain
        );
        
        return requestId;
    }
    
    /**
     * @dev Settle a payment request with automatic chain detection
     * @param _requestId ID of the request to settle
     * @param _paymentReference External payment reference
     */
    function settlePayment(uint256 _requestId, string memory _paymentReference) 
        external 
        payable
        whenNotPaused
        nonReentrant
        requestExists(_requestId)
        requestPending(_requestId)
    {
        PaymentRequest storage request = paymentRequests[_requestId];
        
        // Check if request is expired
        if (request.dueDate != 0 && block.timestamp > request.dueDate) {
            request.status = RequestStatus.Expired;
            emit RequestExpired(_requestId);
            revert("Request has expired");
        }
        
        // Get payer's origin chain info
        (UniversalAccountId memory payerAccount, bool payerIsUEA) =
            IUEAFactory(0x00000000000000000000000000000000000000eA).getOriginForUEA(msg.sender);
        
        string memory payerOriginChain = _getChainName(payerAccount, payerIsUEA);
        
        // Verify the payer is the intended recipient or an authorized processor
        require(msg.sender == request.payer || paymentProcessors[msg.sender], 
                "Only designated payer or authorized processor can settle");
        
        require(bytes(_paymentReference).length > 0, "Payment reference cannot be empty");
        
        // Handle token transfer if it's a direct settlement (not via external payment processor)
        if (msg.sender == request.payer && request.tokenAddress != address(0)) {
            IERC20(request.tokenAddress).safeTransferFrom(
                msg.sender,
                request.requester,
                request.amount
            );
        } else if (msg.sender == request.payer && request.tokenAddress == address(0)) {
            // Handle native token payment
            require(msg.value >= request.amount, "Insufficient payment amount");
            
            // Transfer native tokens to requester
            (bool success, ) = request.requester.call{value: request.amount}("");
            require(success, "Native token transfer failed");
            
            // Refund excess payment
            if (msg.value > request.amount) {
                (bool refundSuccess, ) = msg.sender.call{value: msg.value - request.amount}("");
                require(refundSuccess, "Refund failed");
            }
        }
        
        // Update request status and payment reference
        request.status = RequestStatus.Paid;
        request.paymentReference = _paymentReference;
        
        // Update chain statistics
        chainStats[payerOriginChain].requestsPaid++;
        chainStats[payerOriginChain].totalVolume += request.amount;
        
        emit UniversalRequestPaid(_requestId, msg.sender, _paymentReference, payerOriginChain);
    }
    
    /**
     * @dev Confirm external payment (only by authorized payment processors)
     */
    function confirmExternalPayment(uint256 _requestId, string memory _paymentReference)
        external
        whenNotPaused
        requestExists(_requestId)
        onlyPaymentProcessor
        requestPending(_requestId)
    {
        PaymentRequest storage request = paymentRequests[_requestId];
        
        if (request.dueDate != 0 && block.timestamp > request.dueDate) {
            request.status = RequestStatus.Expired;
            emit RequestExpired(_requestId);
            revert("Request has expired");
        }
        
        require(bytes(_paymentReference).length > 0, "Payment reference cannot be empty");
        
        request.status = RequestStatus.Paid;
        request.paymentReference = _paymentReference;
        
        // Update statistics for the payer's chain
        chainStats[request.payerChain].requestsPaid++;
        chainStats[request.payerChain].totalVolume += request.amount;
        
        emit UniversalRequestPaid(_requestId, request.payer, _paymentReference, request.payerChain);
    }
    
    /**
     * @dev Internal function to get chain name from UniversalAccountId
     */
    function _getChainName(UniversalAccountId memory account, bool isUEA) internal pure returns (string memory) {
        if (!isUEA) {
            return "Push Chain";
        }
        
        bytes32 chainHash = keccak256(abi.encodePacked(account.chainNamespace, account.chainId));
        
        if (chainHash == keccak256(abi.encodePacked("solana", "EtWTRABZaYq6iMfeYKouRu166VU2xqa1"))) {
            return "Solana Devnet";
        } else if (chainHash == keccak256(abi.encodePacked("eip155", "11155111"))) {
            return "Ethereum Sepolia";
        } else {
            return "Unknown Chain";
        }
    }
    
    /**
     * @dev Cancel a pending request (only by requester)
     */
    function cancelRequest(uint256 _requestId)
        external
        requestExists(_requestId)
        onlyRequester(_requestId)
        requestPending(_requestId)
    {
        paymentRequests[_requestId].status = RequestStatus.Cancelled;
        emit RequestCancelled(_requestId, msg.sender);
    }
    
    /**
     * @dev Mark expired requests
     */
    function markExpired(uint256 _requestId)
        external
        requestExists(_requestId)
        requestPending(_requestId)
    {
        PaymentRequest storage request = paymentRequests[_requestId];
        require(request.dueDate != 0, "Request has no due date");
        require(block.timestamp > request.dueDate, "Request has not expired yet");
        
        request.status = RequestStatus.Expired;
        emit RequestExpired(_requestId);
    }
    
    /**
     * @dev Get request details
     */
    function getPaymentRequest(uint256 _requestId) 
        external 
        view 
        requestExists(_requestId) 
        returns (PaymentRequest memory) 
    {
        return paymentRequests[_requestId];
    }
    
    /**
     * @dev Get caller's origin chain information
     */
    function getCallerOrigin() external view returns (UniversalAccountId memory, bool, string memory) {
        (UniversalAccountId memory account, bool isUEA) =
            IUEAFactory(0x00000000000000000000000000000000000000eA).getOriginForUEA(msg.sender);
        
        string memory chainName = _getChainName(account, isUEA);
        return (account, isUEA, chainName);
    }
    
    /**
     * @dev Get chain statistics
     */
    function getChainStats(string memory _chainName) external view returns (ChainStats memory) {
        return chainStats[_chainName];
    }
    
    /**
     * @dev Get all requests created by a user
     */
    function getUserRequests(address _user) external view returns (uint256[] memory) {
        return userRequests[_user];
    }
    
    /**
     * @dev Get all payment requests for a user
     */
    function getUserPayments(address _user) external view returns (uint256[] memory) {
        return userPayments[_user];
    }
    
    /**
     * @dev Get total number of requests
     */
    function getTotalRequests() external view returns (uint256) {
        return _requestCounter;
    }
    
    /**
     * @dev Admin functions
     */
    function setPaymentProcessor(address _processor, bool _authorized) external onlyOwner {
        require(_processor != address(0), "Processor cannot be zero address");
        paymentProcessors[_processor] = _authorized;
        emit PaymentProcessorUpdated(_processor, _authorized);
    }
    
    function setSupportedToken(address _token, bool _supported) external onlyOwner {
        supportedTokens[_token] = _supported;
        emit TokenSupportUpdated(_token, _supported);
    }
    
    function setSupportedChain(bytes32 _chainHash, string memory _chainName, bool _supported) external onlyOwner {
        supportedChains[_chainHash] = _supported;
        if (_supported) {
            chainNames[_chainHash] = _chainName;
        }
        emit ChainSupportUpdated(_chainHash, _chainName, _supported);
    }
    
    function pause() external onlyOwner {
        _pause();
    }
    
    function unpause() external onlyOwner {
        _unpause();
    }
    
    // Emergency withdrawal function
    function emergencyWithdraw(address _token, uint256 _amount) external onlyOwner {
        if (_token == address(0)) {
            (bool success, ) = owner().call{value: _amount}("");
            require(success, "Emergency withdrawal failed");
        } else {
            IERC20(_token).safeTransfer(owner(), _amount);
        }
    }
    
    // Allow contract to receive native tokens
    receive() external payable {}
}