// SPDX-License-Identifier: MIT
pragma solidity ^0.8.22;

import "forge-std/Script.sol";
import "forge-std/console.sol";
import "../src/UniversalPaymentRequest.sol";

contract AddDAIScript is Script {
    address constant UNIVERSAL_PAYMENT_REQUEST = 0xa5fBcd968e655c701bE931869359929123e5dA17;
    address constant MOCK_DAI = 0xaB0e30F0fB27Be073C01E4030250Ad59964302E0;

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(deployerPrivateKey);
        
        UniversalPaymentRequest paymentContract = UniversalPaymentRequest(payable(UNIVERSAL_PAYMENT_REQUEST));
        paymentContract.setSupportedToken(MOCK_DAI, true);
        console.log("Added MockDAI:", MOCK_DAI);
        
        vm.stopBroadcast();
        console.log("DAI supported:", paymentContract.supportedTokens(MOCK_DAI));
    }
}
