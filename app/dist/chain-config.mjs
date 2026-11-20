export const CHAIN_CONFIG={
  version:1,chainId:11155111,chainName:'Ethereum Sepolia',
  game:'',tom:'',rewardSigner:'',deployed:false,
  publicRpc:'https://ethereum-sepolia-rpc.publicnode.com',explorer:'https://sepolia.etherscan.io',
  gameAbi:[
    'function dayNow() view returns (uint64)',
    'function faucet()',
    'function buyAsset(uint8 model,uint256 expectedPrice) returns (uint256)',
    'function list(uint256 id,uint256 price)',
    'function cancelListing(uint256 id)',
    'function buyListing(uint256 id,uint256 expectedPrice)',
    'function beginChallenge(bytes32 roundId)',
    'function claimReward((address player,uint64 day,uint8 stage,uint64 nonce,uint8 bonusMask,uint64 completedAt,bytes32 roundId,bytes32 careerHash) r,bytes signature)',
    'function ownedAssets(address player) view returns (uint256[] ids,uint8[] models,uint256[] prices)',
    'function listings(uint256 offset,uint256 limit) view returns (uint256[] ids,address[] owners,uint8[] models,uint256[] prices)',
    'function totalMinted() view returns (uint256)',
    'function faucetClaimed(address) view returns (bool)',
    'function claimedStages(address,uint64) view returns (uint8)',
    'function claimedQuestMask(address) view returns (uint8)',
    'function attempts(address) view returns (uint64 day,uint64 startedAt,uint64 endsAt,uint64 nonce,uint8 stage,bytes32 roundId)'
  ],
  tokenAbi:[
    'function balanceOf(address) view returns (uint256)',
    'function decimals() view returns (uint8)',
    'function symbol() view returns (string)'
  ]
};
