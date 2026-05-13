const Web3 = require('web3');

let web3;
let contract;

// Initialize Web3
async function initializeWeb3() {
    try {
        web3 = new Web3(new Web3.providers.HttpProvider('http://localhost:8545'));
        const isConnected = await web3.eth.net.isListening();
        console.log('Web3 connected:', isConnected);
        return isConnected;
    } catch (error) {
        console.error('Web3 initialization error:', error);
        return false;
    }
}

// Get user wallet
async function getUserWallet() {
    if (!authToken) return null;

    try {
        const response = await fetch(`${API_BASE_URL}/user/wallet`, {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });
        return await response.json();
    } catch (error) {
        console.error('Wallet fetch error:', error);
        return null;
    }
}

// Record land on blockchain
async function recordLandOnBlockchain(propertyId, documentHash) {
    try {
        const response = await fetch(`${API_BASE_URL}/land/blockchain/record`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ propertyId, documentHash })
        });

        const data = await response.json();
        showAlert(`Land recorded on blockchain: ${data.txHash}`, 'success');
        return data.txHash;
    } catch (error) {
        showAlert('Blockchain recording failed: ' + error.message, 'danger');
    }
}