export const CURRENCY=Object.freeze({symbol:'CRN',name:'王冠币'});
export const nftId=(account,serial)=>`NFT-${account?account+'-':''}${String(serial).padStart(4,'0')}`;
export const displayNftId=id=>String(id);
