// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract SimpleStorage {
    string private _message;
    uint256 private _number;
    address public owner;

    event MessageSet(address indexed sender, string message);
    event NumberSet(address indexed sender, uint256 number);

    constructor(string memory initialMessage) {
        _message = initialMessage;
        _number = 0;
        owner = msg.sender;
    }

    function setMessage(string calldata message) external {
        _message = message;
        emit MessageSet(msg.sender, message);
    }

    function getMessage() external view returns (string memory) {
        return _message;
    }

    function setNumber(uint256 number) external {
        _number = number;
        emit NumberSet(msg.sender, number);
    }

    function getNumber() external view returns (uint256) {
        return _number;
    }
}
