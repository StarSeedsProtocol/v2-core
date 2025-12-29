// SPDX-License-Identifier: GPL-3.0
pragma solidity >=0.5.0;

interface IAstralV2Factory {
    event PairCreated(address indexed token0, address indexed token1, address pair, uint);

    function feeTo() external view returns (address);
    function feeToSetter() external view returns (address);
    
    // ASTRAL ADMIN FEE ADDITIONS
    function adminFeeTo() external view returns (address);
    function adminFeeNumerator() external view returns (uint256);
    function ADMIN_FEE_DENOMINATOR() external view returns (uint256);

    function getPair(address tokenA, address tokenB) external view returns (address pair);
    function allPairs(uint) external view returns (address pair);
    function allPairsLength() external view returns (uint);

    function createPair(address tokenA, address tokenB) external returns (address pair);

    function setFeeTo(address) external;
    function setFeeToSetter(address) external;
    
    // ASTRAL ADMIN FEE SETTERS
    function setAdminFeeTo(address) external;
    function setAdminFeeNumerator(uint256) external;
}
