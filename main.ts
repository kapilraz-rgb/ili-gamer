basic.forever(function () {
    basic.clearScreen()
    // D-Pad on the left side of the 5x5 LED grid
    if (Gamepad.isPressed(Gamepad.GameButton.Up)) {
        led.plot(1, 0)
    }
    if (Gamepad.isPressed(Gamepad.GameButton.Down)) {
        led.plot(1, 2)
    }
    if (Gamepad.isPressed(Gamepad.GameButton.Left)) {
        led.plot(0, 1)
    }
    if (Gamepad.isPressed(Gamepad.GameButton.Right)) {
        led.plot(2, 1)
    }
    // Menu (Touch Logo) at top-right corner
    if (Gamepad.isPressed(Gamepad.GameButton.Menu)) {
        led.plot(4, 0)
    }
    // Onboard A, B, and A+B on the bottom-right
    if (Gamepad.isPressed(Gamepad.GameButton.A)) {
        led.plot(3, 3)
    }
    if (Gamepad.isPressed(Gamepad.GameButton.B)) {
        led.plot(4, 3)
    }
    if (Gamepad.isPressed(Gamepad.GameButton.AB)) {
        led.plot(3, 4)
    }
    basic.pause(30)
})
