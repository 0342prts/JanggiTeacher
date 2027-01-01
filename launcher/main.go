// 장기 공부방 실행 파일: 앱 전체를 담고 있다가 내 컴퓨터 안에서만 열리는 작은 웹 서버로 띄운 뒤 브라우저를 연다.
// 엔진이 여러 스레드를 쓰려면 COOP/COEP 헤더가 필요해서 파일을 직접 여는 대신 이렇게 띄운다.
package main

import (
	"embed"
	"fmt"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path"
	"runtime"
	"strings"
)

//go:embed all:app
var files embed.FS

func open(url string) {
	switch runtime.GOOS {
	case "windows":
		exec.Command("rundll32", "url.dll,FileProtocolHandler", url).Start()
	case "darwin":
		exec.Command("open", url).Start()
	default:
		exec.Command("xdg-open", url).Start()
	}
}

func main() {
	utf8Console()
	root, _ := fs.Sub(files, "app")
	mime.AddExtensionType(".wasm", "application/wasm")
	mime.AddExtensionType(".js", "text/javascript; charset=utf-8")
	mime.AddExtensionType(".nnue", "application/octet-stream")
	fsrv := http.FileServer(http.FS(root))
	h := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cross-Origin-Opener-Policy", "same-origin")
		w.Header().Set("Cross-Origin-Embedder-Policy", "require-corp")
		w.Header().Set("Cross-Origin-Resource-Policy", "same-origin")
		w.Header().Set("Cache-Control", "no-cache")
		if t := mime.TypeByExtension(path.Ext(r.URL.Path)); t != "" {
			w.Header().Set("Content-Type", t)
		}
		fsrv.ServeHTTP(w, r)
	})
	var ln net.Listener
	var err error
	for _, p := range []string{"8765", "8766", "8767", "8768", "8769", "0"} {
		if ln, err = net.Listen("tcp", "127.0.0.1:"+p); err == nil {
			break
		}
	}
	if err != nil {
		fmt.Println("시작하지 못했어요:", err)
		fmt.Scanln()
		os.Exit(1)
	}
	url := "http://localhost:" + strings.Split(ln.Addr().String(), ":")[1] + "/"
	fmt.Println("장기 공부방이 열렸어요.")
	fmt.Println("브라우저가 자동으로 열리지 않으면 이 주소로 들어가세요: " + url)
	fmt.Println("공부를 마치면 이 창을 닫으세요. 이 창을 닫으면 프로그램이 끝나요.")
	if os.Getenv("JANGGI_NO_BROWSER") == "" {
		open(url)
	}
	http.Serve(ln, h)
}
