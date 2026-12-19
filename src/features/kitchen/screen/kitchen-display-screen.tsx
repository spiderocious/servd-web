import { KitchenOrdersBoardScreen } from './kitchen-orders-board-screen'

/**
 * @figma-screen Kitchen · Display (alias → Orders board)
 * @figma-node   2107:394
 * @figma-url    https://www.figma.com/design/dsroCp3uKgv0ksHAbiB2en/Servd?node-id=2107-394
 * @figma-mobile 2115:683
 * @figma-verified 2026-12-18
 * @route /kitchen/display
 * @figma-note Thin wrapper — renders KitchenOrdersBoardScreen, so it shares the Orders board's node
 *   (2107:394). The /kitchen/display route is the one actually registered for the board.
 */
export function KitchenDisplayScreen() {
  return <KitchenOrdersBoardScreen />
}
