// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/UniversalPaymentRequest.sol";

contract AddETHScript is Script {
    address constant UNIVERSAL_PAYMENT_REQUEST = 0xa5fBcd968e655c701bE931869359929123e5dA17;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);
        
        UniversalPaymentRequest paymentContract = UniversalPaymentRequest(payable(UNIVERSAL_PAYMENT_REQUEST));
        paymentContract.setSupportedToken(address(0), true);
        console.log("Added ETH (native token)");
        
        vm.stopBroadcast();
        console.log("ETH supported:", paymentContract.supportedTokens(address(0)));
    }
}
