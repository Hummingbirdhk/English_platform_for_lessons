import { useTori } from './controller/useTori';
import { ToriView } from './ui/Tori';
export function Tori() {
  const model = useTori();
  return <ToriView {...model} />;
}
