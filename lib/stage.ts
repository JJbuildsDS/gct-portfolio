// Small shared state between the page (scroll, pointer) and the hero scene.
// Plain mutable values read inside animation frames, so nothing re-renders.
export const stage = {
    /** True once the visitor has scrolled away from the top. */
    exited: false,
    /** Pointer position over the window, -1 to 1 on both axes. */
    pointerX: 0,
    pointerY: 0,
    /** Which screen edge the hero rooster left through: -1 left, 1 right. */
    exitSide: 1 as 1 | -1,
    /** Set by the hero when the rooster has fully left or returned. */
    heroRoosterGone: false,
    /** True on the still or pre-rendered hero, where no live rooster exists. */
    heroIsStill: false,
}
