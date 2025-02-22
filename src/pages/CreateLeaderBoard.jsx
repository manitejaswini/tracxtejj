import React, { useState } from "react";
import { supabase } from "../utils/supabaseClient";
import { useNavigate, useLocation } from "react-router-dom";
import "../styles/Dashboard.css"; // Ensure this includes the CSS you've provided
import "../styles/CreateLeaderboard.css"; // Include the new CSS file for styling

const CreateLeaderboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email;

  const [leaderboardName, setLeaderboardName] = useState("");
  const [type, setType] = useState("");
  const [time, setTime] = useState("");
  const [topic, setTopic] = useState("");

  const typeOptions = ["gym", "daily", "quiz"];
  const timeOptions = {
    gym: ["1/2 hour", "1 day", "1 week", "1 month"],
    daily: ["1/2 hour", "1 day", "1 week", "1 month"],
    quiz: ["1/2 hour"],
  };

  const createLeaderboard = async () => {
    if (!leaderboardName.trim()) {
      alert("Please enter a leaderboard name.");
      return;
    }

    if (!type || !time) {
      alert("Please select both a type and time.");
      return;
    }

    if (type === "quiz" && !topic.trim()) {
      alert("Please enter a topic for the quiz.");
      return;
    }

    const uniqueId = Date.now().toString(); // Generate a unique ID

    const { data: userProfile, error: fetchError } = await supabase
      .from("user_profiles")
      .select("nickname, steps")
      .eq("email", email)
      .single();

    if (fetchError) {
      console.error("Error fetching user profile:", fetchError);
      alert("Failed to fetch user data. Please try again.");
      return;
    }

    const userNickname = userProfile?.nickname || "Anonymous"; // Default nickname if not set
    const userSteps = userProfile?.steps || 0; // Default steps if not set
    const newLeaderboard = {
      id: uniqueId,
      name: leaderboardName,
      type, // Store selected type
      time, // Store selected time
      topic: type === "quiz" ? topic : null, // Store topic only for quiz
      users: [
        {
          email,
          position: 1,
          nickname: userNickname, // Include the fetched nickname
          steps: type !== "quiz" ? userSteps : null, // Include steps only for non-quiz types
          stake: "unpaid", // Add stake field with default value "unpaid"
        },
      ],
    };

    // Add the leaderboard to the "leaderboards" table
    const { error: leaderboardError } = await supabase
      .from("leaderboards")
      .insert(newLeaderboard);

    if (leaderboardError) {
      console.error("Error creating leaderboard:", leaderboardError);
      alert("Failed to create leaderboard. Please try again.");
      return;
    }

    // Fetch the current leaderboards array for the user
    const { data: userLeaderboards, error: leaderboardsFetchError } = await supabase
      .from("user_profiles")
      .select("leaderboards")
      .eq("email", email)
      .single();

    if (leaderboardsFetchError) {
      console.error("Error fetching user leaderboards:", leaderboardsFetchError);
      alert("Failed to fetch user data. Please try again.");
      return;
    }

    const updatedLeaderboards = userLeaderboards?.leaderboards
      ? [...userLeaderboards.leaderboards, uniqueId]
      : [uniqueId]; // Initialize if undefined

    // Update the user's profile with the new leaderboard ID
    const { error: userError } = await supabase
      .from("user_profiles")
      .update({ leaderboards: updatedLeaderboards })
      .eq("email", email);

    if (userError) {
      console.error("Error updating user profile:", userError);
      alert("Failed to update user profile. Please try again.");
      return;
    }

    alert(`Leaderboard "${leaderboardName}" created successfully!`);

    // Navigate to the "Show Leaderboard" page with the leaderboard ID and email
    navigate("/show-leaderboard", {
      state: { leaderboardId: uniqueId, email },
    });
  };

  return (
    <div className="create-leaderboard-container">
      {/* Animated Background */}
      <div className="animated-bg"></div>

      {/* Floating Particles */}
      {[...Array(4)].map((_, i) => (
        <div key={i} className="particle"></div>
      ))}

      <div className="create-leaderboard-content">
        <h1 className="gradient-text">Create a Leaderboard</h1>

        <div className="form-card">
          <div className="input-group">
            <input
              type="text"
              className="styled-input"
              placeholder="Enter leaderboard name"
              value={leaderboardName}
              onChange={(e) => setLeaderboardName(e.target.value)}
            />
          </div>

          <div className="input-group">
            <label className="select-label">
              Select Type:
              <select
                className="styled-select"
                value={type}
                onChange={(e) => {
                  setType(e.target.value);
                  setTime("");
                  setTopic("");
                }}
              >
                <option value="">--Select--</option>
                {typeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option.charAt(0).toUpperCase() + option.slice(1)}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="input-group">
            <label className="select-label">
              Select Time:
              <select
                className="styled-select"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                disabled={!type}
              >
                <option value="">--Select--</option>
                {type && timeOptions[type].map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {type === "quiz" && (
            <div className="input-group">
              <label className="select-label">
                Quiz Topic:
                <input
                  type="text"
                  className="styled-input"
                  placeholder="Enter quiz topic"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </label>
            </div>
          )}

          <button className="create-button glow-effect" onClick={createLeaderboard}>
            Create Leaderboard
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateLeaderboard;
