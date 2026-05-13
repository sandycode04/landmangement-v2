const Web3 = require('web3');
const fs = require('fs');
const path = require('path');

let web3;
let contract;

const initializeBlockchain = async () => {
  try {
    // Connect to local Ganache or Ethereum network
    const provider = new Web3.providers.HttpProvider(
      process.env.WEB3_PROVIDER || 'http://localhost:8545'
    );
    
    web3 = new Web3(provider);
    
    // Check connection
    const isConnected = await web3.eth.net.isListening();
    if (!isConnected) {
      throw new Error('Failed to connect to blockchain network');
    }

    console.log('✓ Connected to blockchain network');

    // Load contract ABI
    const contractABI = JSON.parse(
      fs.readFileSync(path.join(__dirname, '../blockchain/contractABI.json'), 'utf8')
    );

    const contractAddress = process.env.CONTRACT_ADDRESS || '0x0000000000000000000000000000000000000000';

    contract = new web3.eth.Contract(contractABI, contractAddress);

    return { web3, contract };
  } catch (error) {
    console.error('Blockchain initialization error:', error);
    throw error;
  }
};

const getWeb3 = () => web3;
const getContract = () => contract;

const addLandToBlockchain = async (landData, privateKey) => {
  try {
    const account = web3.eth.accounts.privateKeyToAccount(privateKey);
    
    const tx = {
      from: account.address,
      to: contract.options.address,
      data: contract.methods.registerLand(
        landData.propertyId,
        landData.owner,
        landData.coordinates,
        landData.documentHash
      ).encodeABI(),
      gas: 300000,
      gasPrice: await web3.eth.getGasPrice()
    };

    const signedTx = await web3.eth.accounts.signTransaction(tx, privateKey);
    const receipt = await web3.eth.sendSignedTransaction(signedTx.rawTransaction);

    return receipt;
  } catch (error) {
    console.error('Error adding land to blockchain:', error);
    throw error;
  }
};

const verifyLandOwnership = async (propertyId) => {
  try {
    const result = await contract.methods.getLandDetails(propertyId).call();
    return result;
  } catch (error) {
    console.error('Error verifying land ownership:', error);
    throw error;
  }
};

module.exports = {
  initializeBlockchain,
  getWeb3,
  getContract,
  addLandToBlockchain,
  verifyLandOwnership
};