// SPDX-License-Identifier: GPL-3.0
pragma solidity =0.5.16;

import './interfaces/IAstralV2Factory.sol';
import './AstralV2Pair.sol';

contract AstralV2Factory is IAstralV2Factory {
    address public feeTo;
    address public feeToSetter;

    // ============ ASTRAL ADMIN FEE ADDITIONS ============
    // Admin fee is taken from swap fees before LP distribution
    // Default: 5 / 30 = 1/6 of swap fees go to admin (0.05% of 0.30% = ~16.67% of fees)
    address public adminFeeTo;
    uint256 public adminFeeNumerator = 5;           // Configurable: 0-30
    uint256 public constant ADMIN_FEE_DENOMINATOR = 30;  // Total fee is 30 basis points (0.30%)
    // ====================================================

    mapping(address => mapping(address => address)) public getPair;
    address[] public allPairs;

    event PairCreated(address indexed token0, address indexed token1, address pair, uint);
    // ASTRAL: Event for admin fee changes
    event AdminFeeUpdated(uint256 oldFee, uint256 newFee);
    event AdminFeeToUpdated(address oldAddress, address newAddress);

    constructor(address _feeToSetter) public {
        feeToSetter = _feeToSetter;
        adminFeeTo = _feeToSetter; // Default admin fee recipient to deployer
    }

    function allPairsLength() external view returns (uint) {
        return allPairs.length;
    }

    function createPair(address tokenA, address tokenB) external returns (address pair) {
        require(tokenA != tokenB, 'AstralV2: IDENTICAL_ADDRESSES');
        (address token0, address token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0), 'AstralV2: ZERO_ADDRESS');
        require(getPair[token0][token1] == address(0), 'AstralV2: PAIR_EXISTS');
        bytes memory bytecode = type(AstralV2Pair).creationCode;
        bytes32 salt = keccak256(abi.encodePacked(token0, token1));
        assembly {
            pair := create2(0, add(bytecode, 32), mload(bytecode), salt)
        }
        IAstralV2Pair(pair).initialize(token0, token1);
        getPair[token0][token1] = pair;
        getPair[token1][token0] = pair;
        allPairs.push(pair);
        emit PairCreated(token0, token1, pair, allPairs.length);
    }

    function setFeeTo(address _feeTo) external {
        require(msg.sender == feeToSetter, 'AstralV2: FORBIDDEN');
        feeTo = _feeTo;
    }

    function setFeeToSetter(address _feeToSetter) external {
        require(msg.sender == feeToSetter, 'AstralV2: FORBIDDEN');
        feeToSetter = _feeToSetter;
    }

    // ============ ASTRAL ADMIN FEE FUNCTIONS ============
    
    /// @notice Set the address that receives admin fees
    /// @param _adminFeeTo New admin fee recipient address
    function setAdminFeeTo(address _adminFeeTo) external {
        require(msg.sender == feeToSetter, 'AstralV2: FORBIDDEN');
        emit AdminFeeToUpdated(adminFeeTo, _adminFeeTo);
        adminFeeTo = _adminFeeTo;
    }

    /// @notice Set the admin fee numerator (out of 30 basis points total)
    /// @param _adminFeeNumerator New fee numerator (0-30)
    /// @dev Example: 5 means 5/30 of the 0.30% fee = 0.05% to admin, 0.25% to LPs
    function setAdminFeeNumerator(uint256 _adminFeeNumerator) external {
        require(msg.sender == feeToSetter, 'AstralV2: FORBIDDEN');
        require(_adminFeeNumerator <= ADMIN_FEE_DENOMINATOR, 'AstralV2: FEE_TOO_HIGH');
        emit AdminFeeUpdated(adminFeeNumerator, _adminFeeNumerator);
        adminFeeNumerator = _adminFeeNumerator;
    }
    // ====================================================
}
