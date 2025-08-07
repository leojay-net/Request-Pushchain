// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/UniversalPaymentRequest.sol";

contract AddUSDTScript is Script {
    address constant UNIVERSAL_PAYMENT_REQUEST = 0xa5fBcd968e655c701bE931869359929123e5dA17;
    address constant MOCK_USDT = 0xb7022086144015C9fbf872Fc2915456204CA3f9b;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);
        
        UniversalPaymentRequest paymentContract = UniversalPaymentRequest(payable(UNIVERSAL_PAYMENT_REQUEST));
        paymentContract.setSupportedToken(MOCK_USDT, true);
        console.log("Added MockUSDT:", MOCK_USDT);
        
        vm.stopBroadcast();
        console.log("USDT supported:", paymentContract.supportedTokens(MOCK_USDT));
    }
}
