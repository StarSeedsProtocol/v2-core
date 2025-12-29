// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity >=0.5.0;

/// @title The interface for the Astral V3 Factory
/// @notice The Astral V3 Factory facilitates creation of Astral V3 pools and control over the protocol fees
interface IAstralV3Factory {
    /// @notice Emitted when the owner of the factory is changed
    event OwnerChanged(address indexed oldOwner, address indexed newOwner);

    /// @notice Emitted when a pool is created
    event PoolCreated(
        address indexed token0,
        address indexed token1,
        uint24 indexed fee,
        int24 tickSpacing,
        address pool
    );

    /// @notice Emitted when a new fee amount is enabled for pool creation via the factory
    event FeeAmountEnabled(uint24 indexed fee, int24 indexed tickSpacing);

    // ASTRAL: Protocol fee events
    event ProtocolFeeUpdated(uint8 oldFee, uint8 newFee);
    event ProtocolFeeRecipientUpdated(address oldRecipient, address newRecipient);

    /// @notice Returns the current owner of the factory
    function owner() external view returns (address);

    /// @notice Returns the tick spacing for a given fee amount, if enabled, or 0 if not enabled
    function feeAmountTickSpacing(uint24 fee) external view returns (int24);

    /// @notice Returns the pool address for a given pair of tokens and a fee, or address 0 if it does not exist
    function getPool(
        address tokenA,
        address tokenB,
        uint24 fee
    ) external view returns (address pool);

    /// @notice Creates a pool for the given two tokens and fee
    function createPool(
        address tokenA,
        address tokenB,
        uint24 fee
    ) external returns (address pool);

    /// @notice Updates the owner of the factory
    function setOwner(address _owner) external;

    /// @notice Enables a fee amount with the given tickSpacing
    function enableFeeAmount(uint24 fee, int24 tickSpacing) external;

    // ============ ASTRAL ADMIN FEE FUNCTIONS ============
    /// @notice Returns the protocol fee percentage (0-100, representing 0-100%)
    function protocolFeePercent() external view returns (uint8);

    /// @notice Returns the address that receives protocol fees
    function protocolFeeRecipient() external view returns (address);

    /// @notice Sets the protocol fee percentage
    function setProtocolFeePercent(uint8 _protocolFeePercent) external;

    /// @notice Sets the protocol fee recipient
    function setProtocolFeeRecipient(address _recipient) external;
}
