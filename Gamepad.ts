//% color=#FF6600 icon="\uf11b" block="Gamepad"
namespace Gamepad {
    export enum GameButton {
        // D-pad (4 cardinal directions)
        //% block="Up"
        Up = 0,
        //% block="Down"
        Down = 1,
        //% block="Left"
        Left = 2,
        //% block="Right"
        Right = 3,

        // Major buttons
        //% block="A"
        A = 4,
        //% block="B"
        B = 5,
        //% block="A+B"
        AB = 6,
        //% block="Menu"
        Menu = 7,

        // Diagonals
        //% block="Up-Left"
        UpLeft = 8,
        //% block="Up-Right"
        UpRight = 9,
        //% block="Down-Left"
        DownLeft = 10,
        //% block="Down-Right"
        DownRight = 11
    }

    export class TiltVector {
        constructor(public x: number, public y: number) { }
        public toString(): string {
            return "⟨" + this.x + ", " + this.y + "⟩"
        }
    }

    export class Vec3 {
        constructor(public x: number, public y: number, public z: number) { }
        public toString(): string {
            return "⟨" + this.x + ", " + this.y + ", " + this.z + "⟩"
        }
    }

    class AdaptProfile {
        constructor(
            public label: string,
            public initX: number,
            public initY: number,
            public initZ: number,
            public uVec: Vec3,
            public lVec: Vec3,
            public dVec: Vec3,
            public rVec: Vec3
        ) { }
    }

    let initialized = false
    let backlightOn = true

    // Initial resting position (auto-captured silently)
    let initX = 0
    let initY = 750
    let initZ = -660

    // AdaptTilt state & learned profiles
    let adaptEnabled = true
    let inAdaptTilt = false
    let profiles: AdaptProfile[] = []
    let activeProfile: AdaptProfile = null

    function captureRest() {
        initX = input.acceleration(Dimension.X)
        initY = input.acceleration(Dimension.Y)
        initZ = input.acceleration(Dimension.Z)
    }

    function init() {
        if (initialized) return
        initialized = true
        basic.pause(150)
        captureRest()
        pins.digitalWritePin(DigitalPin.P19, 1)
    }

    /**
     * Var (Round): Get the auto-captured initial resting position ⟨x, y, z⟩
     */
    //% block="init pos ⟨x, y, z⟩"
    //% group="Init Pos"
    export function getInitPos(): Vec3 {
        init()
        return new Vec3(initX, initY, initZ)
    }

    /**
     * Container (Header): Runs automatically at startup to calibrate AdaptTilt
     */
    //% block="Calibrate Adapttilt"
    //% group="AdaptTilt"
    export function calibrateAdaptTilt(body: () => void) {
        init()
        inAdaptTilt = true
        body()
        inAdaptTilt = false
    }

    /**
     * C type: Label slot at top + 4-slot learning setup (U, L, D, R). Only works inside 'Calibrate Adapttilt'.
     */
    //% block="Calibrate setup %label|U %onU|L %onL|D %onD|R %onR"
    //% label.defl="Default"
    //% handlerStatement=1
    //% group="AdaptTilt"
    export function calibrateSetup(
        label: string,
        onU: () => void,
        onL: () => void,
        onD: () => void,
        onR: () => void
    ) {
        if (!inAdaptTilt) return

        captureRest()
        let baseX = initX
        let baseY = initY
        let baseZ = initZ

        // 1. Learn UP (U)
        onU()
        let u = new Vec3(
            input.acceleration(Dimension.X) - baseX,
            input.acceleration(Dimension.Y) - baseY,
            input.acceleration(Dimension.Z) - baseZ
        )

        // 2. Learn LEFT (L)
        onL()
        let l = new Vec3(
            input.acceleration(Dimension.X) - baseX,
            input.acceleration(Dimension.Y) - baseY,
            input.acceleration(Dimension.Z) - baseZ
        )

        // 3. Learn DOWN (D)
        onD()
        let d = new Vec3(
            input.acceleration(Dimension.X) - baseX,
            input.acceleration(Dimension.Y) - baseY,
            input.acceleration(Dimension.Z) - baseZ
        )

        // 4. Learn RIGHT (R)
        onR()
        let r = new Vec3(
            input.acceleration(Dimension.X) - baseX,
            input.acceleration(Dimension.Y) - baseY,
            input.acceleration(Dimension.Z) - baseZ
        )

        let prof = new AdaptProfile(label, baseX, baseY, baseZ, u, l, d, r)

        let found = false
        for (let i = 0; i < profiles.length; i++) {
            if (profiles[i].label == label) {
                profiles[i] = prof
                found = true
                break
            }
        }
        if (!found) profiles.push(prof)
        activeProfile = prof
    }

    /**
     * Stack: Turn AdaptTilt ON or OFF (affects 'button is pressed', 'tilt vector', and 'get degrees')
     */
    //% block="set AdaptTilt %on=toggleOnOff"
    //% group="AdaptTilt"
    export function setAdaptTilt(on: boolean) {
        adaptEnabled = on
    }

    /**
     * Stack: Switch to a calibrated AdaptTilt profile by its label
     */
    //% block="use AdaptTilt label %label"
    //% label.defl="Default"
    //% group="AdaptTilt"
    export function useAdaptLabel(label: string) {
        for (let i = 0; i < profiles.length; i++) {
            if (profiles[i].label == label) {
                activeProfile = profiles[i]
                return
            }
        }
    }

    /**
     * Var (Round): Get the currently active AdaptTilt label
     */
    //% block="active AdaptTilt label"
    //% group="AdaptTilt"
    export function getActiveAdaptLabel(): string {
        return activeProfile ? activeProfile.label : "None"
    }

    function dot(ax: number, ay: number, az: number, v: Vec3): number {
        return ax * v.x + ay * v.y + az * v.z
    }

    function vecMagSq(v: Vec3): number {
        return v.x * v.x + v.y * v.y + v.z * v.z
    }

    /**
     * Var (Round): Get tilt vector ⟨x, y⟩ (-100 to 100); uses AdaptTilt when ON, or standard tilt when OFF
     */
    //% block="tilt vector ⟨x, y⟩"
    export function getTiltVector(): TiltVector {
        init()
        if (!adaptEnabled || !activeProfile) {
            let sx = Math.constrain(Math.round((input.acceleration(Dimension.X) - initX) / 5), -100, 100)
            let sy = Math.constrain(Math.round((input.acceleration(Dimension.Y) - initY) / 5), -100, 100)
            if (Math.abs(sx) < 35) sx = 0
            if (Math.abs(sy) < 35) sy = 0
            return new TiltVector(sx, sy)
        }

        let p = activeProfile
        let dx = input.acceleration(Dimension.X) - p.initX
        let dy = input.acceleration(Dimension.Y) - p.initY
        let dz = input.acceleration(Dimension.Z) - p.initZ

        let uScore = Math.max(0, (dot(dx, dy, dz, p.uVec) / Math.max(1, vecMagSq(p.uVec))) * 100)
        let dScore = Math.max(0, (dot(dx, dy, dz, p.dVec) / Math.max(1, vecMagSq(p.dVec))) * 100)
        let lScore = Math.max(0, (dot(dx, dy, dz, p.lVec) / Math.max(1, vecMagSq(p.lVec))) * 100)
        let rScore = Math.max(0, (dot(dx, dy, dz, p.rVec) / Math.max(1, vecMagSq(p.rVec))) * 100)

        let outX = Math.constrain(Math.round(rScore - lScore), -100, 100)
        let outY = Math.constrain(Math.round(dScore - uScore), -100, 100)

        if (Math.abs(outX) < 25) outX = 0
        if (Math.abs(outY) < 25) outY = 0

        return new TiltVector(outX, outY)
    }

    /**
 * Var (Round): Get tilt angle in degrees (Up = 0°, Left = 90°, Down = 180°, Right = 270°, Centered = 0°)
 */
    //% block="get degrees"
    export function getDegrees(): number {
        let v = getTiltVector()
        if (v.x == 0 && v.y == 0) return 0

        // Up (x=0, y<0) -> 0°, Left (x<0, y=0) -> 90°, Down (x=0, y>0) -> 180°, Right (x>0, y=0) -> 270°
        let rad = Math.atan2(-v.x, -v.y)
        let deg = Math.round((rad * 180) / Math.PI)
        if (deg < 0) deg += 360
        if (deg >= 360) deg -= 360
        return deg
    }

    /**
     * Stack: Turn the screen backlight on or off (LED on P19)
     */
    //% block="set backlight %on=toggleOnOff"
    export function setBacklight(on: boolean) {
        backlightOn = on
        pins.digitalWritePin(DigitalPin.P19, on ? 1 : 0)
    }

    /**
     * Stack: Toggle the screen backlight between on and off (LED on P19)
     */
    //% block="toggle backlight"
    export function toggleBacklight() {
        setBacklight(!backlightOn)
    }

    /**
     * Bool (Hexagon): Unified button & tilt check (automatically uses AdaptTilt if ON, or standard tilt if OFF)
     */
    //% block="button %btn is pressed"
    export function isPressed(btn: GameButton): boolean {
        init()
        let v = getTiltVector()
        let up = v.y < -30
        let down = v.y > 30
        let left = v.x < -30
        let right = v.x > 30

        switch (btn) {
            // D-pad
            case GameButton.Up: return up
            case GameButton.Down: return down
            case GameButton.Left: return left
            case GameButton.Right: return right

            // Major
            case GameButton.A: return input.buttonIsPressed(Button.A)
            case GameButton.B: return input.buttonIsPressed(Button.B)
            case GameButton.AB: return input.buttonIsPressed(Button.AB)
            case GameButton.Menu: return input.logoIsPressed()

            // Diagonals
            case GameButton.UpLeft: return up && left
            case GameButton.UpRight: return up && right
            case GameButton.DownLeft: return down && left
            case GameButton.DownRight: return down && right
        }
        return false
    }

    /**
     * Container (Header): Run code when a major button (A, B, A+B, Menu) is pressed
     */
    //% block="on button %btn pressed"
    export function onButtonPressed(btn: GameButton, handler: () => void) {
        init()
        switch (btn) {
            case GameButton.A:
                input.onButtonPressed(Button.A, handler)
                break
            case GameButton.B:
                input.onButtonPressed(Button.B, handler)
                break
            case GameButton.AB:
                input.onButtonPressed(Button.AB, handler)
                break
            case GameButton.Menu:
                input.onLogoEvent(TouchButtonEvent.Pressed, handler)
                break
        }
    }
}
