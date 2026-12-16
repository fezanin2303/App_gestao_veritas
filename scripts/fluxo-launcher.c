/* Abre o Fluxo neste computador e segura o processo até a janela fechar. */
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <shellapi.h>
#include <stdio.h>

static PROCESS_INFORMATION child;
static HWND window;

static void dirname_of_exe(char *dir, size_t size) {
  GetModuleFileNameA(NULL, dir, (DWORD)size);
  char *slash = strrchr(dir, '\\');
  if (slash) *slash = 0;
}

static int start_server(const char *dir) {
  char node[MAX_PATH];
  char script[MAX_PATH];
  char command[1200];
  snprintf(node, sizeof node, "%s\\node.exe", dir);
  snprintf(script, sizeof script, "%s\\server\\index.mjs", dir);
  snprintf(command, sizeof command, "\"%s\" \"%s\"", node, script);
  SetEnvironmentVariableA("PORT", "4173");
  SetEnvironmentVariableA("HOST", "127.0.0.1");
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

static LRESULT CALLBACK proc(HWND hwnd, UINT msg, WPARAM w, LPARAM l) {
  if (msg == WM_COMMAND && LOWORD(w) == 1) {
    DestroyWindow(hwnd);
    return 0;
  }
  if (msg == WM_DESTROY) {
    stop_server();
    PostQuitMessage(0);
    return 0;
  }
  return DefWindowProcA(hwnd, msg, w, l);
}

int WINAPI WinMain(HINSTANCE instance, HINSTANCE prev, LPSTR cmd, int show) {
  (void)prev;
  (void)cmd;
  (void)show;
  HANDLE mutex = CreateMutexA(NULL, TRUE, "FluxoConsultorioVanessaKlein");
  if (GetLastError() == ERROR_ALREADY_EXISTS) {
    ShellExecuteA(NULL, "open", "http://127.0.0.1:4173/", NULL, NULL, SW_SHOWNORMAL);
    return 0;
  }
  char dir[MAX_PATH];
  dirname_of_exe(dir, sizeof dir);
  if (!start_server(dir)) {
    MessageBoxA(NULL, "Não foi possível iniciar o programa. Reinstale pelo setup.", "Fluxo", MB_ICONERROR);
    return 1;
  }
  Sleep(1200);
  ShellExecuteA(NULL, "open", "http://127.0.0.1:4173/", NULL, NULL, SW_SHOWNORMAL);

  WNDCLASSA wc;
  ZeroMemory(&wc, sizeof wc);
  wc.lpfnWndProc = proc;
  wc.hInstance = instance;
  wc.hCursor = LoadCursor(NULL, IDC_ARROW);
  wc.hbrBackground = (HBRUSH)(COLOR_WINDOW + 1);
  wc.lpszClassName = "FluxoWindow";
  RegisterClassA(&wc);
  window = CreateWindowA("FluxoWindow", "Fluxo", WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU, CW_USEDEFAULT, CW_USEDEFAULT, 420, 160, NULL, NULL, instance, NULL);
  CreateWindowA("STATIC", "O consultório está aberto no navegador.\nFeche esta janela para encerrar o programa.", WS_CHILD | WS_VISIBLE, 16, 16, 380, 48, window, NULL, instance, NULL);
  CreateWindowA("BUTTON", "Encerrar", WS_CHILD | WS_VISIBLE | WS_TABSTOP, 150, 78, 110, 28, window, (HMENU)1, instance, NULL);
  ShowWindow(window, SW_SHOWNORMAL);
  MSG msg;
  while (GetMessageA(&msg, NULL, 0, 0) > 0) {
    TranslateMessage(&msg);
    DispatchMessageA(&msg);
  }
  CloseHandle(mutex);
  return 0;
}
