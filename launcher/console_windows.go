package main

import "syscall"

// 한글이 깨지지 않게 창의 글자 표를 UTF-8로 바꾼다.
func utf8Console() {
	k := syscall.NewLazyDLL("kernel32.dll")
	k.NewProc("SetConsoleOutputCP").Call(65001)
	t, _ := syscall.UTF16PtrFromString("장기 공부방")
	k.NewProc("SetConsoleTitleW").Call(uintptr(unsafePtr(t)))
}
