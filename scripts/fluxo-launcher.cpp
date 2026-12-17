/* Janela própria do Fluxo. Não abre o navegador. */
#include <winsock2.h>
#include <windows.h>
#include <stdio.h>

#include "webview/webview.h"

static PROCESS_INFORMATION child;

static void dirname_of_exe(char *dir, size_t size) {
  GetModuleFileNameA(NULL, dir, (DWORD)size);
  char *slash = strrchr(dir, '\\');
  if (slash) *slash = 0;
}

static int start_server(const char *dir) {
  char command[1200];
  snprintf(command, sizeof command, "\"%s\\node.exe\" \"%s\\server\\index.mjs\"", dir, dir);
  SetEnvironmentVariableA("PORT", "4173");
  SetEnvironmentVariableA("HOST", "127.0.0.1");
  SetEnvironmentVariableA("FLUXO_DESKTOP", "1");
  STARTUPINFOA si;
  ZeroMemory(&si, sizeof si);
  si.cb = sizeof si;
  si.dwFlags = STARTF_USESHOWWINDOW;
  si.wShowWindow = SW_HIDE;
  ZeroMemory(&child, sizeof child);
  return CreateProcessA(NULL, command, NULL, NULL, FALSE, CREATE_NO_WINDOW, NULL, dir, &si, &child);
}

static void stop_server(void) {
  if (!child.hProcess) return;
  TerminateProcess(child.hProcess, 0);
  WaitForSingleObject(child.hProcess, 3000);
  CloseHandle(child.hThread);
  CloseHandle(child.hProcess);
  child.hProcess = NULL;
}

static int wait_port(void) {
  WSADATA wsa;
  if (WSAStartup(MAKEWORD(2, 2), &wsa) != 0) return 0;
  for (int attempt = 0; attempt < 80; attempt++) {
    if (child.hProcess && WaitForSingleObject(child.hProcess, 0) == WAIT_OBJECT_0) return 0;
    SOCKET socket_handle = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
    sockaddr_in address;
    ZeroMemory(&address, sizeof address);
    address.sin_family = AF_INET;
    address.sin_port = htons(4173);
    address.sin_addr.s_addr = htonl(0x7f000001);
    int connected = connect(socket_handle, (sockaddr *)&address, sizeof address);
    closesocket(socket_handle);
    if (connected == 0) return 1;
    Sleep(250);
  }
  return 0;
}

int WINAPI WinMain(HINSTANCE instance, HINSTANCE previous, LPSTR command, int show) {
  (void)instance;
  (void)previous;
  (void)command;
  (void)show;
  HANDLE mutex = CreateMutexA(NULL, TRUE, "FluxoConsultorioVanessaKlein");
  if (GetLastError() == ERROR_ALREADY_EXISTS) {
    HWND existing = FindWindowW(NULL, L"Fluxo");
    if (existing) {
      ShowWindow(existing, SW_RESTORE);
      SetForegroundWindow(existing);
    }
    return 0;
  }
  char dir[MAX_PATH];
  dirname_of_exe(dir, sizeof dir);
  if (!start_server(dir) || !wait_port()) {
    stop_server();
    MessageBoxA(NULL, "Não foi possível abrir o Fluxo. Reinstale pelo setup.", "Fluxo", MB_ICONERROR);
    return 1;
  }
  int code = 0;
  try {
    webview::webview window(false, nullptr);
    window.set_title("Fluxo");
    window.set_size(1360, 860, WEBVIEW_HINT_NONE);
    window.navigate("http://127.0.0.1:4173/");
    window.run();
  } catch (const webview::exception &) {
    MessageBoxA(NULL, "Este Windows não tem o componente de janela do programa. Abra o Microsoft Edge uma vez e inicie o Fluxo de novo.", "Fluxo", MB_ICONERROR);
    code = 1;
  }
  stop_server();
  CloseHandle(mutex);
  return code;
}
