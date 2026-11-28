/**
 * UNSEEN main entry point
 * Routing, boot logic, and UI wiring
 */
type Mode = 'METER' | 'LISTEN' | 'SWEEP' | 'LOG' | 'BESTIARY';
/**
 * Map each Mode to its tab and panel IDs
 */
declare const modeElementMap: Record<Mode, {
    tabId: string;
    panelId: string;
}>;
export type { Mode };
export { modeElementMap };
