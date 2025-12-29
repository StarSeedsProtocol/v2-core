// SPDX-License-Identifier: GPL-2.0-or-later
pragma solidity >=0.5.0;

import './pool/IAstralV3PoolImmutables.sol';
import './pool/IAstralV3PoolState.sol';
import './pool/IAstralV3PoolDerivedState.sol';
import './pool/IAstralV3PoolActions.sol';
import './pool/IAstralV3PoolOwnerActions.sol';
import './pool/IAstralV3PoolEvents.sol';

/// @title The interface for an Astral V3 Pool
/// @notice An Astral pool facilitates swapping and automated market making between any two assets that strictly conform
/// to the ERC20 specification
/// @dev The pool interface is broken up into many smaller pieces
interface IAstralV3Pool is
    IAstralV3PoolImmutables,
    IAstralV3PoolState,
    IAstralV3PoolDerivedState,
    IAstralV3PoolActions,
    IAstralV3PoolOwnerActions,
    IAstralV3PoolEvents
{

}
