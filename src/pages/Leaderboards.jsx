import React, { useState, useEffect } from "react";
import { supabase } from "../utils/supabaseClient";
import { useLocation, useNavigate } from "react-router-dom";
import "../styles/Leaderboards.css"; // ✅ Import styles

const Leaderboards = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [leaderboards, setLeaderboards] = useState([]);

  useEffect(() => {
    const fetchLeaderboards = async () => {
      if (email) {
        const { data, error } = await supabase
          .from("user_profiles")
          .select("leaderboards")
          .eq("email", email)
          .single();

        if (error) {
          console.error("Error fetching leaderboards:", error);
        } else {
          setLeaderboards(data?.leaderboards || []);
        }
      }
    };

    fetchLeaderboards();
  }, [email]);

  const handleCreateLeaderboard = () => {
    navigate("/create-leaderboard", { state: { email } });
  };

  const handleViewLeaderboard = (leaderboardId) => {
    navigate("/show-leaderboard", { state: { leaderboardId, email } });
  };

  return (
    <div className="leaderboard-container">
      {/* Animated Background */}
      <div className="leaderboard-bg"></div>

      {/* Floating Particles */}
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>
      <div className="particle"></div>

      <div className="leaderboard-header">
        <h1 className="leaderboard-title">My Leaderboards</h1>
      </div>

      {leaderboards.length > 0 ? (
        <ul className="leaderboard-list">
          {leaderboards.map((id, index) => (
            <li key={index} className="leaderboard-item">
              <button 
                className="leaderboard-button"
                onClick={() => handleViewLeaderboard(id)}
              >
                View Leaderboard {id}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-state">
          <p>No leaderboards found. Create one to get started!</p>
        </div>
      )}

      <button 
        className="leaderboard-button create-button"
        onClick={handleCreateLeaderboard}
      >
        Create Leaderboard
      </button>
    </div>
  );
};

export default Leaderboards;
