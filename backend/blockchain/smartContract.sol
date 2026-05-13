// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract LandRegistry {
    struct Land {
        string propertyId;
        address owner;
        string locationCoordinates;
        bytes32 documentHash;
        uint256 registrationTime;
        bool verified;
    }

    struct Verification {
        address verifier;
        uint256 timestamp;
        bytes32 signature;
        uint8 level;
    }

    mapping(string => Land) public lands;
    mapping(string => Verification[]) public verifications;
    mapping(string => bool) public registeredProperties;

    address public owner;

    event LandRegistered(string indexed propertyId, address owner, uint256 timestamp);
    event LandVerified(string indexed propertyId, address verifier, uint8 level, uint256 timestamp);
    event LandTransferred(string indexed propertyId, address from, address to, uint256 timestamp);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerLand(
        string memory propertyId,
        address landOwner,
        string memory coordinates,
        bytes32 documentHash
    ) public {
        require(!registeredProperties[propertyId], "Property already registered");

        lands[propertyId] = Land(
            propertyId,
            landOwner,
            coordinates,
            documentHash,
            block.timestamp,
            false
        );

        registeredProperties[propertyId] = true;

        emit LandRegistered(propertyId, landOwner, block.timestamp);
    }

    function verifyLand(
        string memory propertyId,
        bytes32 signature,
        uint8 level
    ) public {
        require(registeredProperties[propertyId], "Property not found");

        verifications[propertyId].push(Verification(
            msg.sender,
            block.timestamp,
            signature,
            level
        ));

        if (level >= 3) {
            lands[propertyId].verified = true;
        }

        emit LandVerified(propertyId, msg.sender, level, block.timestamp);
    }

    function getLandDetails(string memory propertyId) 
        public view returns (Land memory)
    {
        require(registeredProperties[propertyId], "Property not found");
        return lands[propertyId];
    }

    function getVerifications(string memory propertyId)
        public view returns (Verification[] memory)
    {
        return verifications[propertyId];
    }

    function transferLand(string memory propertyId, address newOwner) public {
        require(registeredProperties[propertyId], "Property not found");
        require(msg.sender == lands[propertyId].owner, "Only owner can transfer");

        address previousOwner = lands[propertyId].owner;
        lands[propertyId].owner = newOwner;

        emit LandTransferred(propertyId, previousOwner, newOwner, block.timestamp);
    }
}