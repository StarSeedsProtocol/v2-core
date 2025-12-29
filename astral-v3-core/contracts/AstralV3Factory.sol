// SPDX-License-Identifier: BUSL-1.1
pragma solidity =0.7.6;

import './interfaces/IAstralV3Factory.sol';
import './AstralV3PoolDeployer.sol';
import './NoDelegateCall.sol';
import './AstralV3Pool.sol';

/// @title Canonical Astral V3 factory
/// @notice Deploys Astral V3 pools and manages ownership and control over pool protocol fees
contract AstralV3Factory is IAstralV3Factory, AstralV3PoolDeployer, NoDelegateCall {
    /// @inheritdoc IAstralV3Factory
    address public override owner;

    // ============ ASTRAL ADMIN FEE ADDITIONS ============
    /// @notice Protocol fee percentage (0-100, representing percentage of swap fees)
    /// @dev Default is 10, meaning 10% of swap fees go to protocol
    uint8 public override protocolFeePercent = 10;
    
    /// @notice Address that receives protocol fees
    address public override protocolFeeRecipient;
    // ====================================================

    /// @inheritdoc IAstralV3Factory
    mapping(uint24 => int24) public override feeAmountTickSpacing;
    /// @inheritdoc IAstralV3Factory
    mapping(address => mapping(address => mapping(uint24 => address))) public override getPool;

    constructor() {
        owner = msg.sender;
        protocolFeeRecipient = msg.sender; // Default to deployer
        emit OwnerChanged(address(0), msg.sender);

        // Initialize default fee tiers (same as Uniswap V3)
        feeAmountTickSpacing[500] = 10;    // 0.05% fee, tick spacing 10
        feeAmountTickSpacing[3000] = 60;   // 0.30% fee, tick spacing 60
        feeAmountTickSpacing[10000] = 200; // 1.00% fee, tick spacing 200
        
        emit FeeAmountEnabled(500, 10);
        emit FeeAmountEnabled(3000, 60);
        emit FeeAmountEnabled(10000, 200);
    }

    /// @inheritdoc IAstralV3Factory
    function createPool(
        address tokenA,
        address tokenB,
        uint24 fee
    ) external override noDelegateCall returns (address pool) {
        require(tokenA != tokenB);
        (address token0, address token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0));
        int24 tickSpacing = feeAmountTickSpacing[fee];
        require(tickSpacing != 0);
        require(getPool[token0][token1][fee] == address(0));
        pool = deploy(address(this), token0, token1, fee, tickSpacing);
        getPool[token0][token1][fee] = pool;
        // populate mapping in the reverse direction
        getPool[token1][token0][fee] = pool;
        emit PoolCreated(token0, token1, fee, tickSpacing, pool);
    }

    /// @inheritdoc IAstralV3Factory
    function setOwner(address _owner) external override {
        require(msg.sender == owner);
        emit OwnerChanged(owner, _owner);
        owner = _owner;
    }

    /// @inheritdoc IAstralV3Factory
    function enableFeeAmount(uint24 fee, int24 tickSpacing) public override {
        require(msg.sender == owner);
        require(fee < 1000000);
        require(tickSpacing > 0 && tickSpacing < 16384);
        require(feeAmountTickSpacing[fee] == 0);

        feeAmountTickSpacing[fee] = tickSpacing;
        emit FeeAmountEnabled(fee, tickSpacing);
    }

    // ============ ASTRAL ADMIN FEE FUNCTIONS ============
    
    /// @inheritdoc IAstralV3Factory
    function setProtocolFeePercent(uint8 _protocolFeePercent) external override {
        require(msg.sender == owner, 'AstralV3: FORBIDDEN');
        require(_protocolFeePercent <= 100, 'AstralV3: FEE_TOO_HIGH');
        emit ProtocolFeeUpdated(protocolFeePercent, _protocolFeePercent);
        protocolFeePercent = _protocolFeePercent;
    }

    /// @inheritdoc IAstralV3Factory
    function setProtocolFeeRecipient(address _recipient) external override {
        require(msg.sender == owner, 'AstralV3: FORBIDDEN');
        require(_recipient != address(0), 'AstralV3: ZERO_ADDRESS');
        emit ProtocolFeeRecipientUpdated(protocolFeeRecipient, _recipient);
        protocolFeeRecipient = _recipient;
    }
    // ====================================================
}
