import { useState, useEffect } from "react";
import { supabase } from "../utils/supabaseClient";
import { useLocation } from "react-router-dom";
import "../styles/Requests.css"; 

const Requests = () => {
  const location = useLocation();
  const email = location.state?.email;
  const [requests, setRequests] = useState([]);
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [animatedRequest, setAnimatedRequest] = useState(null);

  // Your existing useEffect and handleRequest functions remain unchanged
  useEffect(() => {
    const fetchRequests = async () => {
      const { data, error } = await supabase
        .from("requests")
        .select("*")
        .eq("receiver_email", email);

      if (error) {
        console.error("Error fetching requests:", error);
        return;
      }

      setRequests(data);
      setLoading(false);
    };

    fetchRequests();
  }, [email]);

  const handleRequest = async (request, accept) => {
    setAnimatedRequest(request.id);
    if (accept) {
      try {
        const { data: leaderboard, error: fetchError } = await supabase
          .from("leaderboards")
          .select("users")
          .eq("id", request.leaderboard_id)
          .single();
  
        if (fetchError) {
          console.error("Error fetching leaderboard:", fetchError);
          setStatusMessage("Failed to process the request.");
          return;
        }
  
        const { data: userProfile, error: profileFetchError } = await supabase
          .from("user_profiles")
          .select("steps, nickname, leaderboards")
          .eq("email", email)
          .single();
  
        if (profileFetchError) {
          console.error("Error fetching user profile:", profileFetchError);
          setStatusMessage("Failed to fetch user profile.");
          return;
        }
  
        const userSteps = userProfile?.steps || 0;
        const userNickname = userProfile?.nickname || "Unknown";
        const existingLeaderboards = Array.isArray(userProfile?.leaderboards)
          ? userProfile.leaderboards
          : [];
  
        const updatedUsers = [
          ...leaderboard.users,
          {
            email,
            nickname: userNickname,
            position: leaderboard.users.length + 1,
            steps: userSteps,
          },
        ];
  
        const { error: updateError } = await supabase
          .from("leaderboards")
          .update({ users: updatedUsers })
          .eq("id", request.leaderboard_id);
  
        if (updateError) {
          console.error("Error updating leaderboard:", updateError);
          setStatusMessage("Failed to process the request.");
          return;
        }
  
        const updatedLeaderboards = [...existingLeaderboards, request.leaderboard_id];
  
        const { error: profileUpdateError } = await supabase
          .from("user_profiles")
          .update({ leaderboards: updatedLeaderboards })
          .eq("email", email);
  
        if (profileUpdateError) {
          console.error("Error updating user profile leaderboards:", profileUpdateError);
          setStatusMessage("Failed to update user profile.");
          return;
        }
  
        const { error: deleteError } = await supabase
          .from("requests")
          .delete()
          .eq("id", request.id);
  
        if (deleteError) {
          console.error("Error removing request:", deleteError);
          setStatusMessage("Failed to remove the request.");
          return;
        }
  
        setStatusMessage(`Successfully joined ${request.leaderboard_name}!`);
      } catch (error) {
        console.error("Error handling request:", error);
        setStatusMessage("Failed to process the request.");
      }
    } else {
      const { error: deleteError } = await supabase
        .from("requests")
        .delete()
        .eq("id", request.id);
  
      if (deleteError) {
        console.error("Error declining request:", deleteError);
        setStatusMessage("Failed to decline the request.");
        return;
      }
  
      setStatusMessage("Request declined.");
    }
  
    setTimeout(() => {
      setRequests((prev) => prev.filter((r) => r.id !== request.id));
      setAnimatedRequest(null);
    }, 500);
  };

  if (loading) {
    return (
      <div className="requests-container">
        <div className="animated-bg"></div>
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading requests...</p>
        </div>
      </div>
    );
  }

  if (!requests.length) {
    return (
      <div className="requests-container">
        <div className="animated-bg"></div>
        <div className="empty-state">
          <div className="character no-requests"></div>
          <h2 className="gradient-text">No Pending Requests</h2>
          <p>When someone invites you to join a leaderboard, you'll see it here!</p>
        </div>
      </div>
    );
  }

  return (
    <div className="requests-container">
      {/* Animated Background */}
      <div className="animated-bg"></div>
      
      {/* Floating Particles */}
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>

      <div className="requests-content">
        <h1 className="gradient-text">Friend Requests</h1>
        
        {statusMessage && (
          <div className="status-message">
            <p>{statusMessage}</p>
          </div>
        )}

        <div className="requests-list">
          {requests.map((request) => (
            <div 
              key={request.id} 
              className={`request-card ${animatedRequest === request.id ? 'animate-out' : ''}`}
            >
              <div className="character friend-avatar"></div>
              <div className="request-info">
                <h3>{request.sender_email}</h3>
                <p>has invited you to join</p>
                <h4>{request.leaderboard_name}</h4>
              </div>
              <div className="request-actions">
                <button 
                  className="accept-btn"
                  onClick={() => handleRequest(request, true)}
                >
                  Accept
                </button>
                <button 
                  className="decline-btn"
                  onClick={() => handleRequest(request, false)}
                >
                  Decline
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Requests;
