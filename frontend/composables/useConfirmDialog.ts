type ConfirmOptions = {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
};

export const useConfirmDialog = () => {
  const open = ref(false);
  const options = reactive<Required<ConfirmOptions>>({
    title: 'Confirmer la modification ?',
    message: '',
    confirmText: 'Confirmer',
    cancelText: 'Annuler',
  });
  let resolver: ((value: boolean) => void) | null = null;

  const confirm = (nextOptions: ConfirmOptions) => {
    options.title = nextOptions.title ?? 'Confirmer la modification ?';
    options.message = nextOptions.message;
    options.confirmText = nextOptions.confirmText ?? 'Confirmer';
    options.cancelText = nextOptions.cancelText ?? 'Annuler';
    open.value = true;
    return new Promise<boolean>((resolve) => {
      resolver = resolve;
    });
  };

  const answer = (value: boolean) => {
    open.value = false;
    resolver?.(value);
    resolver = null;
  };

  return { open, options, confirm, answer };
};
