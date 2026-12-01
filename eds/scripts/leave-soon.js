const waitFor = (check, timeout = 20000) => new Promise((resolve) => {
  const start = Date.now();
  const tick = () => {
    if (check()) resolve(true);
    else if (Date.now() - start > timeout) resolve(false);
    else setTimeout(tick, 100);
  };
  tick();
});

/**
 * Early stub for window.openLeaveSoonVariant (callable from Target/console before
 * the block and the modal are ready). The leave-soon block overrides it; calls
 * are queued until the modal exists.
 */
function installLeaveSoonStub() {
  const stub = async (variant = 'banner') => {
    const ready = await waitFor(
      () => window.openLeaveSoonVariant !== stub && window.leaveSoonModal,
    );
    if (ready) window.openLeaveSoonVariant(variant);
  };
  window.openLeaveSoonVariant = stub;
}

/**
 * Preloads the leave-soon modal and exposes it as window.leaveSoonModal.
 */
async function preloadLeaveSoonModal() {
  try {
    const [{ createModal }, { loadFragment }] = await Promise.all([
      // eslint-disable-next-line import/no-cycle
      import('../blocks/modal/modal.js'),
      // eslint-disable-next-line import/no-cycle
      import('../blocks/fragment/fragment.js'),
    ]);
    const fragment = await loadFragment('/eds/forms/leave-soon');
    window.leaveSoonModal = await createModal(fragment.childNodes);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('Failed to preload leave-soon modal:', e);
  }
}

// Self-contained: importing this module (for side effects) wires everything up.
installLeaveSoonStub();
if (window.requestIdleCallback) {
  window.requestIdleCallback(preloadLeaveSoonModal, { timeout: 1500 });
} else {
  setTimeout(preloadLeaveSoonModal, 500);
}
