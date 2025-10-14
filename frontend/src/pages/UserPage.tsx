import Layout from '../components/shared/Layout';
import ReservaManager from '../components/user/ReservaManager';

export default function UserPage() {
  return (
    <Layout title="Reservas IoT - Usuario">
      <ReservaManager />
    </Layout>
  );
}