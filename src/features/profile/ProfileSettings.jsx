import { useSelector } from "react-redux";
import EditProfile from "./EditProfile";
import Loader from "../../components/Loader";

export default function ProfileSettings() {
  const { data: user, loading } = useSelector((state) => state.user);
  if (loading)
    return (
      <div className="flex justify-center my-16">
        <Loader />
      </div>
    );
  return user ? <EditProfile user={user} /> : null;
}
