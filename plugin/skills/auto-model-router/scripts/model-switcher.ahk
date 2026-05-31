; Auto Model Router - optional AutoHotkey fallback for Antigravity IDE
; Requires AutoHotkey v2.0.
;
; Prefer switch-model.js. This file is only a manual fallback if CDP is not
; available on the user's machine.

#Requires AutoHotkey v2.0
#SingleInstance Force

#HotIf WinActive("ahk_exe Antigravity.exe") or WinActive("ahk_exe antigravity.exe") or WinActive("Antigravity")

^!1::SwitchModel("Claude Opus 4.6")
^!2::SwitchModel("Gemini 3.1 Pro")
^!3::SwitchModel("Claude Sonnet 4.6")
^!4::SwitchModel("Gemini 3.5 Flash")

SwitchModel(modelName) {
    originalClip := A_Clipboard

    Send "^+p"
    Sleep 400

    A_Clipboard := "Change Model"
    Send "^v"
    Sleep 300
    Send "{Enter}"
    Sleep 400

    A_Clipboard := modelName
    Send "^v"
    Sleep 300
    Send "{Enter}"
    Sleep 200

    A_Clipboard := originalClip
    ToolTip "Model -> " modelName
    SetTimer () => ToolTip(), -2000
}

#HotIf

ToolTip "Auto Model Router fallback active`nCtrl+Alt+1 = Opus`nCtrl+Alt+2 = Gemini"
SetTimer () => ToolTip(), -3000
