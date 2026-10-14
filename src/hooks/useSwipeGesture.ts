import { useRef, useEffect, useCallback } from 'react';
import { useAppStore, type ActiveTab } from '@/store/useAppStore';

// Abas primárias ordenadas para a navegação por gesto swipe
const SWIPE_TABS: ActiveTab[] = ['dashboard', 'transactions', 'accounts', 'goals'];

interface UseSwipeGestureOptions {
  threshold?: number; // Distância mínima horizontal em px (default: 60)
  maxDuration?: number; // Tempo máximo de duração do gesto em ms (default: 650)
  disabled?: boolean;
}

export function useSwipeGesture(options: UseSwipeGestureOptions = {}) {
  const { threshold = 60, maxDuration = 650, disabled = false } = options;
  const { activeTab, setActiveTab } = useAppStore();

  const touchStartRef = useRef<{ x: number; y: number; time: number; shouldIgnore: boolean }>({
    x: 0,
    y: 0,
    time: 0,
    shouldIgnore: false,
  });

  const onTouchStart = useCallback(
    (e: React.TouchEvent | TouchEvent) => {
      if (disabled) return;

      const touch = e.touches[0];
      if (!touch) return;

      const target = e.target as HTMLElement | null;

      // Proteção de componentes: ignora se o toque começou em inputs, tabelas ou containers com scroll horizontal próprio
      const isInteractiveOrScrollable = target?.closest(
        'input, textarea, select, button[role="slider"], [data-no-swipe="true"], .overflow-x-auto, table, canvas'
      );

      // Proteção contra colisão com gestures nativos do sistema (ex: voltar na borda esquerda do iOS/Android)
      const isEdgeGesture = touch.clientX < 24 || touch.clientX > window.innerWidth - 24;

      if (isInteractiveOrScrollable || isEdgeGesture) {
        touchStartRef.current.shouldIgnore = true;
        return;
      }

      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        time: Date.now(),
        shouldIgnore: false,
      };
    },
    [disabled]
  );

  const onTouchEnd = useCallback(
    (e: React.TouchEvent | TouchEvent) => {
      if (disabled || touchStartRef.current.shouldIgnore) return;

      const touch = e.changedTouches[0];
      if (!touch) return;

      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      const duration = Date.now() - touchStartRef.current.time;

      // Reseta estado de controle
      touchStartRef.current.shouldIgnore = false;

      // Valida duração do gesto (evita arrastes lentos ou toques mantidos)
      if (duration > maxDuration) return;

      const absDeltaX = Math.abs(deltaX);
      const absDeltaY = Math.abs(deltaY);

      // Critérios rigorosos para garantir que foi um swipe horizontal intencional e não rolagem vertical
      const isHorizontalSwipe = absDeltaX >= threshold && absDeltaX > absDeltaY * 1.5;

      if (!isHorizontalSwipe) return;

      const currentIndex = SWIPE_TABS.indexOf(activeTab);

      // Se a aba atual estiver entre as abas primárias
      if (currentIndex !== -1) {
        if (deltaX < 0) {
          // Swipe para a esquerda -> Próxima aba
          if (currentIndex < SWIPE_TABS.length - 1) {
            const nextTab = SWIPE_TABS[currentIndex + 1];
            setActiveTab(nextTab);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(12);
            }
          }
        } else if (deltaX > 0) {
          // Swipe para a direita -> Aba anterior
          if (currentIndex > 0) {
            const prevTab = SWIPE_TABS[currentIndex - 1];
            setActiveTab(prevTab);
            if (typeof navigator !== 'undefined' && navigator.vibrate) {
              navigator.vibrate(12);
            }
          }
        }
      } else {
        // Se estiver em uma tela secundária (ex: configurações, investimentos) e arrastar para a direita -> Retorna ao Dashboard
        if (deltaX > threshold) {
          setActiveTab('dashboard');
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate(12);
          }
        }
      }
    },
    [disabled, maxDuration, threshold, activeTab, setActiveTab]
  );

  return {
    touchHandlers: {
      onTouchStart,
      onTouchEnd,
    },
  };
}
