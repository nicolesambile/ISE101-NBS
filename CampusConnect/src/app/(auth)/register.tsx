import AuthForm from '@/components/AuthForm';
import { useAuth } from '@/context/AuthContext';

export default function RegisterScreen() {
  const { error } = useAuth();

  return <AuthForm mode="register" configurationError={error} />;
}
