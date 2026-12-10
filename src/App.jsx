import { BrowserRouter, Route, Routes } from "react-router-dom";
import ProtectedLayout from "./components/ProtectedLayout";
import PublicLayout from "./components/PublicLayout";
import Login from "./features/auth/Login";
import Profile from "./features/profile/Profile";
import Personality from "./features/profile/Personality";
import ProfileSettings from "./features/profile/ProfileSettings";
import Feed from "./features/feed/Feed";
import Events from "./features/events/Events";
import EventFeed from "./features/events/EventFeed";
import { Provider } from "react-redux";
import appStore from "./utils/appStore";
import Error404 from "./components/Error404";
import Connections from "./features/connections/Connections";
import Premium from "./features/premium/Premium";
import Chat from "./features/chat/Chat";
import FormerMatches from "./features/connections/FormerMatches";

function App() {
  return (
    <div className="app-root" data-theme="night">
      <Provider store={appStore}>
        <BrowserRouter basename="/">
          <Routes>
            <Route element={<PublicLayout />}>
              <Route path="/login" element={<Login />} />
            </Route>

            <Route path="/" element={<ProtectedLayout />}>
              <Route index element={<Feed />} />
              <Route path="events" element={<Events />} />
              <Route path="events/:eventId" element={<EventFeed />} />
              <Route path="profile" element={<Profile />} />
              <Route path="profile/edit" element={<ProfileSettings />} />
              <Route path="profile/personality" element={<Personality />} />
              <Route path="connections" element={<Connections />} />
              <Route path="matches/history" element={<FormerMatches />} />
              <Route path="premium" element={<Premium />} />
              <Route path="chat/:toUserId" element={<Chat />} />
            </Route>
            <Route path="*" element={<Error404 />} />
          </Routes>
        </BrowserRouter>
      </Provider>
    </div>
  );
}

export default App;
