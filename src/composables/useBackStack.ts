import { onBeforeUnmount, watch, type Ref } from 'vue';

/** Pilha de coisas que o botão "voltar" do Android deve fechar antes de sair da tela. */
const stack: Array<() => void> = [];

export function closeTop(): boolean {
  const close = stack.pop();
  if (!close) return false;
  close();
  return true;
}

/** Registra um sheet/dialog: enquanto `open` for true, "voltar" fecha ele. */
export function useBackClose(open: Ref<boolean>) {
  const close = () => {
    open.value = false;
  };
  const remove = () => {
    const i = stack.lastIndexOf(close);
    if (i >= 0) stack.splice(i, 1);
  };
  watch(open, (v) => (v ? stack.push(close) : remove()));
  onBeforeUnmount(remove);
}
