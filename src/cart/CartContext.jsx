import React, { useEffect, useMemo, useReducer } from "react";
import { CartContext } from "./cartContext";

// 1. Khởi tạo Context đã được tạo sẵn


const STORAGE_KEY = "cart_state_v1";

const initialState = {
  items: {},
};

// Hàm khởi tạo state đồng bộ từ localStorage
const init = (initial) => {
  if (typeof window === "undefined") return initial; // Tránh lỗi khi chạy SSR (Next.js)
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : initial;
  } catch (e) {
    console.error("Failed to parse cart state", e);
    return initial;
  }
};

function cartReducer(state, action) {
  switch (action.type) {
    case "ADD": {
      const p = action.product;
      const current = state.items[p.id];
      const nextQty = (current?.qty ?? 0) + 1;
      return {
        ...state,
        items: {
          ...state.items,
          [p.id]: { product: p, qty: nextQty },
        },
      };
    }
    case "REMOVE": {
      const next = { ...state.items };
      delete next[action.id];
      return { ...state, items: next };
    }
    case "INC": {
      const current = state.items[action.id];
      if (!current) return state;
      return {
        ...state,
        items: {
          ...state.items,
          [action.id]: { ...current, qty: current.qty + 1 },
        },
      };
    }
    case "DEC": {
      const current = state.items[action.id];
      if (!current) return state;
      const nextQty = current.qty - 1;
      if (nextQty <= 0) {
        const next = { ...state.items };
        delete next[action.id];
        return { ...state, items: next };
      }
      return {
        ...state,
        items: {
          ...state.items,
          [action.id]: { ...current, qty: nextQty },
        },
      };
    }
    case "CLEAR":
      return initialState;
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  // Sử dụng tham số thứ 3 (init) để khởi tạo state từ localStorage
  const [state, dispatch] = useReducer(cartReducer, initialState, init);

  // Chỉ cần 1 useEffect để lưu dữ liệu khi state thay đổi
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const api = useMemo(() => {
    const list = Object.values(state.items);
    const count = list.reduce((sum, it) => sum + it.qty, 0);
    const subtotal = list.reduce((sum, it) => sum + it.qty * it.product.price, 0);

    return {
      itemsMap: state.items,
      itemsList: list,
      count,
      subtotal,
      add: (product) => dispatch({ type: "ADD", product }),
      remove: (id) => dispatch({ type: "REMOVE", id }),
      inc: (id) => dispatch({ type: "INC", id }),
      dec: (id) => dispatch({ type: "DEC", id }),
      clear: () => dispatch({ type: "CLEAR" }),
    };
  }, [state]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}