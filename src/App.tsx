import React, { useState, useEffect, useRef } from "react";
import { 
  MessageSquare, 
  RefreshCw, 
  Power, 
  Home, 
  WifiOff, 
  X, 
  HelpCircle, 
  Smartphone,
  CheckCircle2,
  ZoomIn,
  ZoomOut,
  Maximize2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function App() {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<"home" | "info">("home");
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);
  const [showInfoModal, setShowInfoModal] = useState<boolean>(false);
  const [isInsideIframe, setIsInsideIframe] = useState<boolean>(false);
  
  // Smart scale setting specifically for mobile devices to scale desktop WhatsApp Web layout into smartphone screen bounds
  const [iframeScale, setIframeScale] = useState<number>(() => {
    const saved = localStorage.getItem("app_zoom_scale");
    return saved ? parseFloat(saved) : 0.70; // 0.70 is perfect default for responsive mobile fit
  });

  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Monitor connectivity & iframe nesting details
  useEffect(() => {
    try {
      setIsInsideIframe(window.self !== window.top);
    } catch (e) {
      setIsInsideIframe(true);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    // Initial fallback timer to hide splash loading
    const fallbackTimer = setTimeout(() => {
      setLoading(false);
    }, 4000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearTimeout(fallbackTimer);
    };
  }, []);

  // Persist scale configuration
  const handleScaleChange = (newScale: number) => {
    const clamped = Math.max(0.40, Math.min(newScale, 1.20));
    const rounded = Math.round(clamped * 100) / 100;
    setIframeScale(rounded);
    localStorage.setItem("app_zoom_scale", rounded.toString());
  };

  // Perform soft reload of the WhatsApp iframe
  const handleReload = () => {
    setLoading(true);
    if (iframeRef.current) {
      try {
        iframeRef.current.src = "/proxy-wa";
      } catch (e) {
        window.location.reload();
      }
    }
    // Automatically dismiss the spinner after a safe frame initiation window
    setTimeout(() => setLoading(false), 2000);
  };

  // Complete data/session wipe
  const handleWipeAndRestart = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      
      // Wipe all cookies
      const cookies = document.cookie.split(";");
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i];
        const eqPos = cookie.indexOf("=");
        const name = eqPos > -1 ? cookie.substring(0, eqPos) : cookie;
        document.cookie = name.trim() + "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/";
      }
    } catch (e) {
      console.warn("Wiping store failed:", e);
    }
    window.location.reload();
  };

  return (
    <div className="h-screen w-screen bg-[#f0f2f5] font-sans flex flex-col justify-between overflow-hidden relative select-none text-[#111b21] antialiased">
      
      {/* Splash / Active Phone Loader Screen */}
      <AnimatePresence>
        {loading && (
          <motion.div 
            id="splash-screen"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: "easeInOut" }}
            className="fixed inset-0 z-[9999] bg-[#075E54] flex flex-col items-center justify-center p-6 text-white"
          >
            <div className="flex-grow flex flex-col items-center justify-center gap-6">
              <motion.div 
                animate={{ scale: [1, 1.08, 1] }} 
                transition={{ repeat: Infinity, duration: 1.8, ease: "easeInOut" }}
                className="bg-white/10 p-5 rounded-full"
              >
                <div className="bg-[#25D366] text-white p-4 rounded-full shadow-xl">
                  <MessageSquare className="w-14 h-14 fill-white stroke-none" />
                </div>
              </motion.div>
              
              <h2 className="text-xl font-bold tracking-tight text-white/95">
                WhatsApp Mobile Web
              </h2>
              <p className="text-xs text-emerald-100 opacity-80 text-center max-w-xs leading-relaxed">
                Загрузка обоймы для смартфонов...
              </p>
            </div>
            
            <div className="flex flex-col items-center gap-3 mb-8">
              <div className="flex gap-2">
                <span className="w-2.5 h-2.5 bg-white rounded-full animate-bounce delay-100" />
                <span className="w-2.5 h-2.5 bg-white rounded-full animate-bounce delay-200" />
                <span className="w-2.5 h-2.5 bg-white rounded-full animate-bounce delay-300" />
              </div>
              <div className="text-[10px] uppercase tracking-widest text-emerald-100/60 font-semibold font-mono">
                PWA Mobile Mode ACTIVE
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modern Compact Smartphone Header */}
      <header className="h-[60px] min-h-[60px] bg-[#075E54] px-4 flex items-center justify-between shadow-[0_2px_8px_rgba(0,0,0,0.15)] z-50">
        <div className="flex items-center gap-2.5">
          <div className="bg-[#128C7E] text-white w-9 h-9 rounded-full flex items-center justify-center font-bold text-base select-none shadow-sm">
            WA
          </div>
          <div>
            <h1 className="font-semibold text-base tracking-[0.2px] select-none text-white leading-tight">
              WhatsApp Web PWA
            </h1>
            <span className="text-[9px] text-[#25D366] font-bold block leading-none mt-0.5 uppercase tracking-wider">
              Режим смартфона активен
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick Info Trigger */}
          <button 
            onClick={() => setShowInfoModal(true)}
            className="bg-white/12 border-none text-white p-2 rounded-md hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
            title="Инструкция"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {/* Refresh Action */}
          <button 
            onClick={handleReload}
            className="bg-white/12 border-none text-white p-2 rounded-md hover:bg-white/20 active:scale-95 transition-all cursor-pointer"
            title="Обновить сессию"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Reset Security Action */}
          <button 
            onClick={() => setShowResetConfirm(true)}
            className="bg-[#ef4444] border-none text-white p-2 rounded-md hover:bg-red-600 active:scale-95 transition-all cursor-pointer"
            title="Сбросить все сессии"
          >
            <Power className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Network Alert Banner */}
      {!isOnline && (
        <div className="bg-red-500 text-white text-xs px-4 py-2 flex items-center justify-between gap-2 z-40 shadow-inner">
          <span className="flex items-center gap-1.5">
            <WifiOff className="w-4 h-4 animate-pulse" />
            Отсутствует подключение к сети Интернет.
          </span>
          <button onClick={handleReload} className="underline underline-offset-2 hover:text-rose-100 font-bold">
            Повторить
          </button>
        </div>
      )}

      {/* Smartphone Scaling Control Bar */}
      <div className="bg-white border-b border-[#e9edef] text-[#667781] text-xs px-4 py-2 flex items-center justify-between z-40 shadow-sm">
        <div className="flex items-center gap-2">
          <Smartphone className="w-4 h-4 text-[#075E54]" />
          <span className="font-medium text-[#41525d]">Масштаб: {Math.round(iframeScale * 100)}%</span>
        </div>
        
        <div className="flex items-center gap-1">
          <button 
            onClick={() => handleScaleChange(iframeScale - 0.05)}
            className="w-7 h-7 flex items-center justify-center bg-[#f0f2f5] hover:bg-[#e9edef] rounded-md text-[#111b21] hover:text-[#075E54] active:scale-90 transition-all font-bold cursor-pointer"
            title="Уменьшить масштаб"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button 
            onClick={() => handleScaleChange(0.70)}
            className="px-2 h-7 flex items-center justify-center bg-[#f0f2f5] hover:bg-[#e9edef] rounded-md text-[#111b21] hover:text-[#075E54] text-[10px] font-semibold tracking-wider active:scale-90 transition-all cursor-pointer"
            title="Сбросить масштаб"
          >
            <Maximize2 className="w-3 h-3 mr-1" />
            <span>СБРОС</span>
          </button>
          <button 
            onClick={() => handleScaleChange(iframeScale + 0.05)}
            className="w-7 h-7 flex items-center justify-center bg-[#f0f2f5] hover:bg-[#e9edef] rounded-md text-[#111b21] hover:text-[#075E54] active:scale-90 transition-all font-bold cursor-pointer"
            title="Увеличить масштаб"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Core Viewport containing scaled Iframe */}
      <main className="flex-grow w-full relative bg-[#efeae2] flex flex-col justify-between overflow-hidden">
        
        {isInsideIframe && (
          <div className="bg-[#e8f5e9] border-b border-emerald-200/55 px-4 py-2.5 text-emerald-900 text-[11px] flex flex-col gap-1.5 z-40 shadow-sm">
            <span className="flex items-center gap-1.5 leading-tight">
              <span className="text-emerald-700 font-bold">⚠️ ВНИМАНИЕ:</span>
              <span>
                Откройте приложение в новой вкладке для корректной генерации QR-кода.
              </span>
            </span>
            <button 
              onClick={() => window.open(window.location.origin, "_blank")}
              className="w-full py-1 bg-[#25D366] hover:bg-emerald-500 text-slate-900 font-bold rounded shadow-sm text-[10px] transition-all cursor-pointer text-center active:scale-98"
            >
              Открыть во весь экран 🚀
            </button>
          </div>
        )}

        {isOnline ? (
          <div className="w-full h-full relative overflow-hidden" id="iframe-viewport">
            {loading && (
              <div className="absolute inset-0 bg-[#f0f2f5] flex items-center justify-center z-30">
                <div className="text-center">
                  <div className="w-8 h-8 border-3 border-[#075E54]/20 border-t-[#075E54] rounded-full animate-spin mx-auto mb-3.5" />
                  <p className="text-xs text-[#667781] font-medium">Подключение к WhatsApp Web...</p>
                </div>
              </div>
            )}
            
            {/* The scaled wrapper mechanism that scales desktop site elements seamlessly to fit any smartphone viewport */}
            <div 
              style={{
                width: `${100 / iframeScale}%`,
                height: `${100 / iframeScale}%`,
                transform: `scale(${iframeScale})`,
                transformOrigin: "top left",
              }}
              className="absolute left-0 top-0 transition-transform duration-200"
            >
              <iframe
                ref={iframeRef}
                id="wa-frame-wrapper"
                src="/proxy-wa"
                allow="camera *; microphone *; display-capture *; autoplay *; clipboard-write *; notifications *"
                className="w-full h-full border-none outline-none bg-white"
                onLoad={() => setLoading(false)}
              />
            </div>
          </div>
        ) : (
          <div className="flex-grow flex flex-col items-center justify-center p-6 text-center gap-4 bg-white">
            <div className="p-3.5 bg-[#f0f2f5] rounded-full text-[#667781]">
              <WifiOff className="w-10 h-10" />
            </div>
            <h3 className="text-base font-bold text-[#111b21]">Оффлайн Режим</h3>
            <p className="text-xs text-[#667781] max-w-xs">
              Убедитесь, что ваше интернет-соединение активно для загрузки внешних ресурсов WhatsApp.
            </p>
            <button 
              onClick={handleReload}
              className="mt-1 px-4 py-2 bg-[#075E54] text-white rounded-md font-medium text-xs tracking-wide hover:bg-emerald-800 active:scale-95 transition-all text-center cursor-pointer"
            >
              Попробовать снова
            </button>
          </div>
        )}
      </main>

      {/* Bottom Nav Bar */}
      <footer className="h-[60px] min-h-[60px] bg-white border-t border-[#e9edef] flex items-center justify-around px-2 z-50 pb-safe shadow-sm">
        {/* Home / Reload */}
        <button 
          onClick={() => {
            setActiveTab("home");
            handleReload();
          }}
          className={`flex flex-col items-center justify-center flex-1 h-full gap-0.5 transition-colors cursor-pointer ${
            activeTab === "home" ? "text-[#075E54]" : "text-[#667781]"
          }`}
        >
          <Home className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3px] select-none">Экран</span>
        </button>

        {/* Dynamic Zoom In */}
        <button 
          onClick={() => handleScaleChange(iframeScale + 0.05)}
          className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 text-[#667781] hover:text-[#075E54] transition-colors active:scale-95 cursor-pointer"
        >
          <ZoomIn className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3px] select-none">Приблизить</span>
        </button>

        {/* Dynamic Zoom Out */}
        <button 
          onClick={() => handleScaleChange(iframeScale - 0.05)}
          className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 text-[#667781] hover:text-[#075E54] transition-colors active:scale-95 cursor-pointer"
        >
          <ZoomOut className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3px] select-none">Отдалить</span>
        </button>

        {/* Help */}
        <button 
          onClick={() => setShowInfoModal(true)}
          className="flex flex-col items-center justify-center flex-1 h-full gap-0.5 text-[#667781] hover:text-[#075E54] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-[18px] h-[18px]" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.3px] select-none">Связать</span>
        </button>
      </footer>

      {/* Informative Help Guide Modal */}
      <AnimatePresence>
        {showInfoModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white border border-[#e9edef] rounded-xl w-full max-w-sm p-4 relative overflow-y-auto max-h-[85vh] shadow-[0_4px_24px_rgba(0,0,0,0.15)] text-[#111b21]"
            >
              <button 
                onClick={() => setShowInfoModal(false)}
                className="absolute top-3.5 right-3.5 text-[#8696a0] hover:text-[#111b21] p-1 rounded-full hover:bg-[#f0f2f5] transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2.5 mb-4 border-b border-[#f0f2f5] pb-2.5">
                <div className="p-2 bg-[#f0f2f5] rounded-full text-[#075E54]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-base text-[#111b21]">Связывание со смартфоном</h3>
                  <p className="text-[10px] text-[#667781]">Идеальное отображение на телефоне</p>
                </div>
              </div>

              <div className="space-y-3.5 text-xs text-[#41525d] leading-relaxed">
                <div>
                  <h4 className="font-semibold text-[#075E54] flex items-center gap-1.5 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#128C7E]" /> 1. Получение QR-кода
                  </h4>
                  <p className="text-[11px] text-[#667781] pl-5">
                    Код появится на главном экране. Пожалуйста, используйте кнопки масштаба <b>Приблизить/Отдалить</b> для корректировки размера QR-кода под камеру вашего второго телефона!
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#075E54] flex items-center gap-1.5 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#128C7E]" /> 2. Сканирование и привязка
                  </h4>
                  <p className="text-[11px] text-[#667781] pl-5">
                    Откройте оригинальный WhatsApp на вашем втором телефоне, перейдите в <b>Экран Настройки → Связанные устройства</b> и нажмите кнопку <b>Привязать устройство</b> для сканирования QR с этого экрана.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-[#075E54] flex items-center gap-1.5 mb-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#128C7E]" /> 3. Полноэкранный режим PWA
                  </h4>
                  <p className="text-[11px] text-[#667781] pl-5">
                    В меню браузера нажмите кнопку <b>"Поделиться"</b> → <b>"На экран Домой"</b> (для Safari/iOS) или <b>"Установить приложение"</b> (для Chrome/Android), чтобы приложение открывалось как нативная программа во весь экран!
                  </p>
                </div>

                <div className="p-2.5 bg-[#f0f2f5] border border-[#e9edef] rounded-lg mt-1 text-[11px] text-[#667781]">
                  <b>Важно:</b> Наш прокси-сервер автоматически сохраняет сессионные куки непосредственно на домене вашего PWA приложения. Вы не потеряете сессию и авторизация сохранится при закрытии страницы или перезагрузке телефона!
                </div>
              </div>

              <div className="mt-5 flex justify-end">
                <button 
                  onClick={() => setShowInfoModal(false)}
                  className="w-full py-2 bg-[#075E54] text-white font-semibold rounded-md active:scale-95 transition-all text-xs shadow-sm hover:bg-emerald-800 cursor-pointer"
                >
                  Продолжить работу
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Wipe/Reset Confirmation Overlay */}
      <AnimatePresence>
        {showResetConfirm && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="bg-white border border-[#e9edef] rounded-xl w-full max-w-sm p-5 relative shadow-[0_4px_24px_rgba(0,0,0,0.15)] text-[#111b21]"
            >
              <h3 className="font-semibold text-base text-[#111b21] mb-1.5">Сбросить сессию?</h3>
              <p className="text-xs text-[#667781] mb-5 leading-normal">
                Решение полностью очистит cookies и сессионные файлы WhatsApp Web, сбросив все активные сессии. Потребуется повторное сканирование QR-кода.
              </p>
              
              <div className="flex items-center gap-2 justify-end">
                <button 
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 text-[#667781] hover:text-[#111b21] text-xs font-medium hover:bg-[#f0f2f5] rounded-md transition-all cursor-pointer"
                >
                  Отмена
                </button>
                <button 
                  onClick={handleWipeAndRestart}
                  className="px-3 py-1.5 bg-[#ef4444] hover:bg-red-600 text-white rounded-md text-xs font-semibold active:scale-95 transition-all cursor-pointer"
                >
                  Очистить сессии
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
