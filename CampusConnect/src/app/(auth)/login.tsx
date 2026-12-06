import AuthForm from '@/components/AuthForm';
import { useAuth } from '@/context/AuthContext';

export default function LoginScreen() {
  const { error } = useAuth();

  return <AuthForm mode="login" configurationError={error} />;
}
