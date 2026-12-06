# Agent 1 → Agent 2：漫游点击接线

状态：Agent 2 已在聊天中确认本契约，场景使用 registerWalkRequest 和 selector=":not(*)"，并补上 isDebugMode 守卫。Agent 1 已动态接入根宿主。真实鼠标锁定留待共同实测。

## 责任边界

- Agent 1 维护 `#enter-walk`。锁定后仅通过 `hidden` 隐藏操作区，不卸载按钮；路由切换会重新挂载按钮，React `onClick` 自动重新连接。
- Agent 1 的 `onClick` 只同步调用 `useExhibitionStore.getState().requestWalk()`，不直接锁定、不假设成功、不通过 effect 延迟申请。
- Agent 2 维护 Drei PointerLockControls 的 ref 和实际锁定动作。场景挂载时调用 `registerWalkRequest(handler)`，effect 清理时调用其返回的注销函数。当前 three-stdlib 的 `controls.lock()` 丢弃原生 Promise，因此处理器在用户点击的同步调用栈中直接对 Drei 管理的 Canvas 执行 `requestPointerLock()`，接住 rejection；Drei 仍负责实际浏览器锁定事件与鼠标环视。
- 只有这一条点击路径。禁止再用 `selector="#enter-walk"` 绑定点击，禁止额外绑定 document 点击。当前 Drei 10.7.9 只在 effect 时查询 selector，遗漏后续重建的按钮；不传 selector 又会绑定 document。使用永不匹配的 `selector=":not(*)"` 禁用其默认点击绑定。
- 注册处理器必须检查 `active`、`document.hasFocus()`、`document.hidden`、`isPopupOpen`、`isDebugMode` 和真实 `document.pointerLockElement`。不满足条件立即返回，拒绝申请时处理 promise/error，不能把失败视为成功。
- 不因按钮点击而写 `isPointerLocked=true`。宿主由真实 `pointerlockchange` 读取 `document.pointerLockElement` 同步 store；Drei 的 lock/unlock 事件用于场景清键等输入处理，不另造锁定状态。

## 场景侧接线示意（由 Agent 2 在 Canvas 内实现）

```tsx
useEffect(() => {
  return useExhibitionStore.getState().registerWalkRequest(() => {
    const state = useExhibitionStore.getState();
    if (!active || !document.hasFocus() || document.hidden ||
        state.isPopupOpen || state.isDebugMode || document.pointerLockElement) return;
    if (!controlsRef.current || typeof canvas.requestPointerLock !== 'function') return;
    try {
      canvas.requestPointerLock()?.catch(clearInput); // 同步申请，处理异步失败
    } catch {
      clearInput();
    }
  });
}, [active, canvas]);

// 结合实际 ref 类型、enabled 条件及申请失败处理完善：
<PointerLockControls ref={controlsRef} selector=":not(*)" />
```

## 联合验收

1. 直接访问 `/exhibition`，点击开始，真实锁定成功后按钮隐藏且节点保留。
2. Esc 后实际浏览器事件使按钮重新显示为“继续漫游”；再次点击申请成功。
3. 打开展品自动解锁；关闭后“继续漫游”能重新申请。
4. 返回首页再进入、浏览器后退前进，各重复三次，新按钮仍能申请且一次点击只请求一次。
5. 拒绝锁定、失焦、离开展馆不会误报成功；按键清空，首页不继续逐帧渲染。

网页自动化替换 requestPointerLock 并模拟 pointerlockchange，以核验按钮 DOM 生命周期，同时测试 store 回调的同步性与注册清理；不代表真实锁定验收。
