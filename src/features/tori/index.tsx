import { useTori } from './controller/useTori';
import { ToriView } from './ui/Tori';
export function Tori({ role = null }: { role?: 'teacher' | 'student' | null }) {
  const model = useTori(role);
  return <ToriView {...model} />;
}
