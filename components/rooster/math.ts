export const damp = (current: number, target: number, rate: number, dt: number) => current + (target - current) * (1 - Math.exp(-rate * dt))
export const dampAngle = (current: number, target: number, rate: number, dt: number) => {
    const diff = Math.atan2(Math.sin(target - current), Math.cos(target - current))
    return current + diff * (1 - Math.exp(-rate * dt))
}
