
import React, { useEffect, useState } from "react";
import { supabase } from "../utils/supabaseClient";
import { useLocation, useNavigate } from "react-router-dom";
import EthereumTransaction from "/src/pages/EthereumTransaction.jsx";
import axios from "axios";
import "../styles/ShowLeaderboard.css";


const ShowLeaderboard = () => {
  useEffect(() => {
    const fontLink = document.createElement('link');
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Orbitron:wght@400;600&display=swap';
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);
  }, []);

  const location = useLocation();
  const navigate = useNavigate();
  const leaderboardId = location.state?.leaderboardId;
  const email = location.state?.email;
  const [leaderboard, setLeaderboard] = useState(null);
  const [remainingTime, setRemainingTime] = useState(null);
  const [topic, setTopic] = useState("");
  const [showInvitePopup, setShowInvitePopup] = useState(false);
  const [recipientNickname, setRecipientNickname] = useState("");
  const [inviteStatus, setInviteStatus] = useState("");
  const [stakeStatus, setStakeStatus] = useState("");
  const [transactionHash, setTransactionHash] = useState(null);
  const [loading, setLoading] = useState(true);
  const defaultWalletAddress = "0x2B5c206516c34896D41DB511BAB9E878F8C1C109";

  useEffect(() => {
    const fetchLeaderboard = async () => {
      if (!leaderboardId) return;

      const { data, error } = await supabase
        .from("leaderboards")
        .select("*")
        .eq("id", leaderboardId)
        .single();

      if (error) {
        console.error("Error fetching leaderboard:", error);
        alert("Failed to fetch leaderboard. Please try again.");
        return;
      }

      setLeaderboard(data);
      setLoading(false);
      updateRemainingTime(data.end_time);
    };

    fetchLeaderboard();
  }, [leaderboardId]);

  // Timer functions
  const updateRemainingTime = (endTime) => {
    if (!endTime) return;

    const endTimeDate = new Date(endTime);
    const interval = setInterval(() => {
      const now = new Date();
      const difference = endTimeDate - now;

      if (difference <= 0) {
        clearInterval(interval);
        setRemainingTime("Time's up!");
      } else {
        const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
        const minutes = Math.floor((difference / 1000 / 60) % 60);
        const seconds = Math.floor((difference / 1000) % 60);
        setRemainingTime(`${hours}h ${minutes}m ${seconds}s`);
      }
    }, 1000);

    return () => clearInterval(interval);
  };

  const calculateEndTime = (time) => {
    const now = new Date();
    switch (time) {
      case "1/2 day":
        return new Date(now.getTime() + 12 * 60 * 60 * 1000).toISOString();
      case "1 day":
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
      case "1 week":
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
      case "1 month":
        return new Date(now.setMonth(now.getMonth() + 1)).toISOString();
      default:
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    }
  };

  const startLeaderboard = async () => {
    if (!leaderboard) {
      alert("Leaderboard not loaded.");
      return;
    }

    const startTime = new Date().toISOString();
    const endTime = calculateEndTime(leaderboard.time);

    const { error } = await supabase
      .from("leaderboards")
      .update({ start_time: startTime, end_time: endTime })
      .eq("id", leaderboardId);

    if (error) {
      console.error("Error starting leaderboard:", error);
      alert("Failed to start the leaderboard.");
      return;
    }

    setLeaderboard({ ...leaderboard, start_time: startTime, end_time: endTime });
    updateRemainingTime(endTime);
  };

  const inviteUser = async () => {
    setInviteStatus("");

    if (!recipientNickname.trim()) {
      setInviteStatus("Please enter a valid nickname.");
      return;
    }

    const { data: user, error: userError } = await supabase
      .from("user_profiles")
      .select("email, nickname")
      .eq("nickname", recipientNickname)
      .single();

    if (userError || !user) {
      setInviteStatus("The nickname is not registered.");
      return;
    }

    const { error: requestError } = await supabase.from("requests").insert({
      sender_email: email,
      receiver_email: user.email,
      leaderboard_id: leaderboardId,
      leaderboard_name: leaderboard.name,
    });

    if (requestError) {
      console.error("Error sending invitation:", requestError);
      setInviteStatus("Failed to send invitation. Please try again.");
      return;
    }

    setInviteStatus(`Invitation sent to ${recipientNickname} (${user.email})!`);
    setRecipientNickname("");
    setShowInvitePopup(false);
  };

  const handleStartQuiz = async () => {
    if (!topic) {
      alert("Please enter a topic!");
      return;
    }

    try {
      const response = await axios.post("http://localhost:5000/generate-mcqs", { topic });
      const questions = response.data.questions || [];

      if (questions.length === 0) {
        alert("No questions generated!");
        return;
      }

      navigate("/quiz", { state: { questions, leaderboardId, email } });
    } catch (error) {
      console.error("Error fetching questions:", error);
      alert("Error generating quiz. Try again!");
    }
  };

  const handleTransactionSuccess = async (txHash) => {
    setTransactionHash(txHash);
    setStakeStatus("Transaction successful! Updating leaderboard...");

    const updatedUsers = leaderboard.users.map((user) =>
      user.email === email
        ? { ...user, stake: true, transactionHash: txHash }
        : user
    );

    const { error: updateError } = await supabase
      .from("leaderboards")
      .update({ users: updatedUsers })
      .eq("id", leaderboardId);

    if (updateError) {
      console.error("Error updating leaderboard:", updateError);
      setStakeStatus("Failed to update leaderboard. Please try again.");
      return;
    }

    setLeaderboard({ ...leaderboard, users: updatedUsers });
    setStakeStatus("Stake successful! You are now added to the leaderboard.");
  };

  const handleTransactionFailure = (error) => {
    console.error("Transaction failed:", error);
    setStakeStatus("Failed to stake ETH. Please try again.");
  };

  if (loading) {
    return (
      <div className="leaderboard-container">
        <div className="animated-bg"></div>
        <div className="loading-spinner">
          <p className="gradient-text" style={{ fontSize: 18 }}>Loading leaderboard... ⌛</p>
        </div>
      </div>
    );
  }

  if (!leaderboard) {
    return (
      <div className="leaderboard-container">
        <div className="animated-bg"></div>
        <div className="error-state">
          <h2 style={{ fontSize: 22 }}>Leaderboard not found</h2>
          <p style={{ fontSize: 18 }}>Please check your connection and try again.</p>
        </div>
      </div>
    );
  }

  const sortedUsers = [...leaderboard.users].sort((a, b) => b.steps - a.steps);

  return (
    <div className="leaderboard-container">
      <div className="animated-bg"></div>
      <div className="leaderboard-content">
        <div className="header-section">
          <h1 className="gradient-text title-animation" style={{ fontSize: 36 }}>👑 {leaderboard.name}</h1>
          {remainingTime && (
            <div className="timer-section">
              <span className="timer-icon">⏰</span>
              <span className="gradient-text" style={{ fontSize: 18 }}>{remainingTime}</span>
            </div>
          )}
        </div>

        <div className="participants-section">
          <div className="section-header">
            <span className="section-icon">👥</span>
            <h2 className="gradient-text" style={{ fontSize: 20 }}>Participants</h2>
          </div>
          <div className="participants-list">
            {sortedUsers.map((user, index) => (
              <div key={index} className="participant-card">
                <div className="participant-rank">
                  {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `#${index + 1}`}
                </div>
                <div className="participant-info">
                  <span className="participant-name" style={{ fontSize: 16 }}>{user.nickname}</span>
                  <span className="participant-email" style={{ fontSize: 14 }}>({user.email})</span>
                  <div className="participant-stats">
                    <span className="stats-icon">🏆</span>
                    <span style={{ fontSize: 14 }}>Position: {index + 1}</span>
                    <span className="stats-divider">•</span>
                    <span style={{ fontSize: 14 }}>Steps: {user.steps}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="user-section">
          <p className="gradient-text user-email" style={{ fontSize: 16 }}>📧 Your email: {email}</p>
        </div>

        <div className="action-buttons">
          {!leaderboard.start_time && (
            <button onClick={startLeaderboard} className="invite-button">
              <span className="button-icon">🎮</span>
              <span style={{ fontSize: 16 }}>Start Competition</span>
            </button>
          )}
          <button onClick={() => setShowInvitePopup(true)} className="invite-button">
            <span className="button-icon">✉️</span>
            <span style={{ fontSize: 16 }}>Invite People</span>
          </button>
        </div>

        <div className="stake-section">
          <div className="section-header">
            <span className="section-icon">💰</span>
            <h3 className="gradient-text" style={{ fontSize: 18 }}>Stake ETH to Join</h3>
          </div>
          <div className="stake-content">
            <EthereumTransaction
              defaultWalletAddress={defaultWalletAddress}
              onSuccess={handleTransactionSuccess}
              onFailure={handleTransactionFailure}
            />
            {stakeStatus && <p className="status-message" style={{ fontSize: 14 }}>{stakeStatus}</p>}
          </div>
        </div>

        {leaderboard.type === "quiz" && (
          <div className="quiz-section">
            <div className="section-header">
              <span className="section-icon">📝</span>
              <h3 className="gradient-text" style={{ fontSize: 18 }}>Start Quiz</h3>
            </div>
            <div className="quiz-content">
              <input
                type="text"
                className="styled-input"
                placeholder="Enter a topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
              />
              <button onClick={handleStartQuiz} className="invite-button">
                <span className="button-icon">🎯</span>
                <span style={{ fontSize: 16 }}>Start Quiz</span>
              </button>
            </div>
          </div>
        )}

        {showInvitePopup && (
          <div className="popup-overlay">
            <div className="popup-content">
              <h3 className="gradient-text" style={{ fontSize: 20 }}>✉️ Invite to {leaderboard.name}</h3>
              <div className="input-group">
                <input
                  type="text"
                  className="styled-input"
                  placeholder="Enter recipient's nickname"
                  value={recipientNickname}
                  onChange={(e) => setRecipientNickname(e.target.value)}
                />
              </div>
              <div className="popup-buttons">
                <button onClick={inviteUser} className="send-button">
                  <span className="button-icon">📨</span>
                  <span style={{ fontSize: 16 }}>Send Invite</span>
                </button>
                <button onClick={() => setShowInvitePopup(false)} className="cancel-button">
                  ❌ <span style={{ fontSize: 16 }}>Cancel</span>
                </button>
              </div>
              {inviteStatus && <p className="status-message" style={{ fontSize: 14 }}>{inviteStatus}</p>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ShowLeaderboard;
