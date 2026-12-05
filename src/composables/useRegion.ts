import { ref } from 'vue';
import { detectUf } from '@/services/location';
import { UFS } from '@/services/region';
import { usePrefs } from '@/stores/prefs';
import { toast } from './useActions';

const detecting = ref(false);

export function useRegion() {
  const prefs = usePrefs();

  /** prompt=true pede permissão; announce mostra o resultado num aviso */
  async function detect(prompt: boolean, announce = true) {
    if (detecting.value) return;
    detecting.value = true;
    const r = await detectUf(prompt);
    detecting.value = false;
    if (r.uf) {
      const changed = prefs.uf !== r.uf;
      prefs.uf = r.uf;
      prefs.ufSource = 'gps';
      if (announce || changed) toast(`Sua região: ${UFS[r.uf]}`, 'location_on');
    } else if (announce) {
      toast(
        'reason' in r && r.reason === 'denied' ? 'Sem acesso à localização. Escolha seu estado em Filtros.' : 'Não deu para achar sua região. Escolha o estado em Filtros.',
        'location_off',
      );
    }
  }

  function setManual(uf: string | null) {
    prefs.uf = uf;
    prefs.ufSource = uf ? 'manual' : null;
  }

  /** Na abertura: pede uma vez; depois só atualiza em silêncio se a região veio do GPS */
  async function onLaunch() {
    if (prefs.ufSource === 'manual') return;
    if (!prefs.locationAsked) {
      prefs.locationAsked = true;
      await detect(true, true);
    } else {
      await detect(false, false);
    }
  }

  return { detecting, detect, setManual, onLaunch };
}
