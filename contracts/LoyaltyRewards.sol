// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract LoyaltyRewards {
    address public owner;

    struct Member {
        uint256 points;
        uint256 totalEarned;
        uint256 totalRedeemed;
    }

    mapping(address => Member) private _members;

    event PointsAwarded(address indexed member, uint256 points, string reason);
    event PointsRedeemed(address indexed member, uint256 points);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function awardPoints(address member, uint256 points, string calldata reason) external onlyOwner {
        require(member != address(0), "Invalid address");
        require(points > 0, "Points must be > 0");
        _members[member].points += points;
        _members[member].totalEarned += points;
        emit PointsAwarded(member, points, reason);
    }

    function redeemPoints(uint256 points) external {
        require(points > 0, "Points must be > 0");
        require(_members[msg.sender].points >= points, "Insufficient points");
        _members[msg.sender].points -= points;
        _members[msg.sender].totalRedeemed += points;
        emit PointsRedeemed(msg.sender, points);
    }

    function getMember(address member) external view returns (uint256 points, uint256 totalEarned, uint256 totalRedeemed) {
        Member storage m = _members[member];
        return (m.points, m.totalEarned, m.totalRedeemed);
    }

    function getTier(address member) external view returns (string memory) {
        uint256 total = _members[member].totalEarned;
        if (total >= 10000) return "Platinum";
        if (total >= 5000) return "Gold";
        if (total >= 1000) return "Silver";
        if (total >= 100) return "Bronze";
        return "None";
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }
}
