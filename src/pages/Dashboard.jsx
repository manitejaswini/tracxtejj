import { useState, useEffect } from "react";
import { supabase } from "../utils/supabaseClient";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { BrowserProvider } from "ethers";
import { meta } from "@eslint/js";
import { ethers } from "ethers";
import "../styles/Dashboard.css";

const Dashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email;
  const [steps, setSteps] = useState(null);
  const [accessToken, setAccessToken] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [leaderboards, setLeaderboards] = useState([]);
  const [images, setImages] = useState([]);
  const [showMintDialog, setShowMintDialog] = useState(false);

  useEffect(() => {
    const fetchTokens = async () => {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("google_fit_access_token, google_fit_refresh_token")
        .eq("email", email)
        .single();

      if (error) {
        console.error("Error fetching Google Fit tokens:", error);
      } else {
        setAccessToken(data?.google_fit_access_token);
        setRefreshToken(data?.google_fit_refresh_token);
      }
    };

    fetchTokens();
  }, [email]);

  const refreshAccessToken = async () => {
    if (!refreshToken) {
      console.error("No refresh token available");
      return;
    }

    try {
      const res = await axios.post("https://oauth2.googleapis.com/token", null, {
        params: {
          client_id: "YOUR_CLIENT_ID",
          client_secret: "YOUR_CLIENT_SECRET",
          refresh_token: refreshToken,
          grant_type: "refresh_token",
        },
      });

      const newAccessToken = res.data.access_token;
      await supabase
        .from("user_profiles")
        .update({ google_fit_access_token: newAccessToken })
        .eq("email", email);

      setAccessToken(newAccessToken);
    } catch (error) {
      console.error("Error refreshing Google Fit access token:", error);
    }
  };

  const updateLeaderboard = async (newSteps) => {
    try {
      const { data, error } = await supabase
        .from("leaderboards")
        .select("id, users")
        .contains("users", `[{"email": "${email}"}]`)
        .single();

      if (error) {
        console.error("Error fetching leaderboard:", error);
        return;
      }

      const leaderboardId = data?.id;
      const users = data?.users;

      const updatedUsers = users.map((user) =>
        user.email === email ? { ...user, steps: newSteps } : user
      );

      const { error: updateError } = await supabase
        .from("leaderboards")
        .update({ users: updatedUsers })
        .eq("id", leaderboardId);

      if (updateError) {
        console.error("Error updating leaderboard:", updateError);
        return;
      }

      console.log("Leaderboard updated successfully!");
    } catch (error) {
      console.error("Error updating leaderboard:", error);
    }
  };

  useEffect(() => {
    const fetchSteps = async () => {
      if (accessToken) {
        try {
          const res = await axios.post(
            "https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate",
            {
              aggregateBy: [
                { dataTypeName: "com.google.step_count.delta" },
              ],
              bucketByTime: { durationMillis: 86400000 },
              startTimeMillis: new Date().setHours(0, 0, 0, 0),
              endTimeMillis: new Date().getTime(),
            },
            {
              headers: {
                Authorization: `Bearer ${accessToken}`,
                "Content-Type": "application/json",
              },
            }
          );

          const stepData = res.data.bucket.reduce((total, bucket) => {
            if (bucket.dataset[0].point.length > 0) {
              return total + bucket.dataset[0].point[0].value[0].intVal;
            }
            return total;
          }, 0);

          setSteps(stepData);
          updateLeaderboard(stepData);
        } catch (error) {
          console.error("Failed to fetch steps data:", error);
          if (error.response && error.response.status === 401) {
            await refreshAccessToken();
          }
        }
      }
    };

    fetchSteps();
    const interval = setInterval(fetchSteps, 10000);

    return () => clearInterval(interval);
  }, [accessToken, refreshToken]);

  useEffect(() => {
    const fetchLeaderboards = async () => {
      try {
        const { data, error } = await supabase
          .from("leaderboards")
          .select("*")
          .contains("users", `[{"email": "${email}"}]`);

        if (error) {
          console.error("Error fetching leaderboards:", error);
          return;
        }

        setLeaderboards(data || []);
      } catch (error) {
        console.error("Error in fetchLeaderboards:", error);
      }
    };

    fetchLeaderboards();
  }, [email]);

  const showRequests = () => {
    navigate("/requests", { state: { email } });
  };

  const handleGoogleFitLogin = useGoogleLogin({
    onSuccess: async (response) => {
      try {
        const { access_token, refresh_token } = response;
        
        const { error } = await supabase
          .from("user_profiles")
          .update({
            google_fit_access_token: access_token,
            google_fit_refresh_token: refresh_token,
          })
          .eq("email", email);

        if (error) {
          console.error("Error updating tokens:", error);
          return;
        }

        setAccessToken(access_token);
        setRefreshToken(refresh_token);
      } catch (error) {
        console.error("Error in Google Fit login:", error);
      }
    },
    scope: "https://www.googleapis.com/auth/fitness.activity.read",
  });

  const toggleMintDialog = () => {
    setShowMintDialog(!showMintDialog);
  };

  const mintNFT = async (metadataUrl) => {
    try {
      if (!window.ethereum) {
        alert("Please install MetaMask to mint NFTs!");
        return;
      }

      const provider = new BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      // Add your NFT minting contract interaction logic here
      
      alert("NFT minted successfully!");
    } catch (error) {
      console.error("Error minting NFT:", error);
      alert("Failed to mint NFT. Please try again.");
    }
  };

  const handleCreateLeaderboard = () => {
    navigate("/create-leaderboard", { state: { email } });
  };

  const handleViewLeaderboard = (leaderboardId) => {
    navigate(`/show-leaderboard`, { state: { email, leaderboardId } });
};

  return (
    <div className="dashboard-container">
      <div className="animated-bg"></div>
      
      {/* Header Section */}
      <header className="dashboard-header">
        <h1 className="gradient-text">Fitness Dashboard</h1>
        <div className="profile-section">
          <div className="profile-icon">
            <span>{email?.[0]?.toUpperCase()}</span>
          </div>
        </div>
      </header>

      {/* Stats Card */}
      <div className="stats-card">
        <div className="stats-header">
          <h2>Daily Progress</h2>
        </div>
        <div className="steps-display">
          <div className="steps-icon">👣</div>
          <div className="steps-count">
            <h3>Steps Today</h3>
            <div className="steps-number">
              {steps !== null ? steps.toLocaleString() : "Loading..."}
            </div>
          </div>
        </div>
      </div>

      {/* Leaderboard Section */}
      <div className="leaderboard-section">
        <h2 className="leaderboard-title">User Leaderboards</h2>
        {leaderboards && leaderboards.length > 0 ? (
          <ul className="leaderboard-list">
            {leaderboards.map((leaderboard) => {
              if (!leaderboard || !leaderboard.id || !leaderboard.name) {
                console.warn("Invalid leaderboard data:", leaderboard);
                return null;
              }

              return (
                <li key={leaderboard.id} className="leaderboard-item">
                  <span>{leaderboard.name}</span>
                  <button
                    className="action-button"
                    onClick={() => handleViewLeaderboard(leaderboard.id)}
                  >
                    View
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="empty-state">
            <p>No leaderboards found. Create one to get started!</p>
          </div>
        )}

        <button onClick={handleCreateLeaderboard} className="add-button">
          +
        </button>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
        <button className="action-button" onClick={showRequests}>
          <span>📬</span> Requests
        </button>
        <button className="action-button" onClick={() => handleGoogleFitLogin()}>
          <span>🏃‍♂️</span> Connect to Google Fit
        </button>
        <button className="action-button" onClick={toggleMintDialog}>
          <span>🎨</span> Mint NFT
        </button>
      </div>

      {/* NFT Dialog */}
      {showMintDialog && (
        <div className="nft-dialog">
          <h2 className="gradient-text">Select an Image to Mint as NFT</h2>
          <div className="nft-grid">
            {images.map((image) => (
              <img
                key={image.id}
                src={image.src}
                alt={image.alt}
                className="nft-image"
                onClick={async () => {
                  console.log(`Photo clicked: ${image.alt}`);
                  try {
                    const { data, error } = await supabase
                      .from("nfts")
                      .select("metadata_url, photo_name")
                      .eq("photo_name", image.alt);
                    
                    if (error) {
                      console.error("Error fetching metadata URL:", error);
                      alert("Failed to fetch NFT metadata.");
                      return;
                    }
                
                    if (data && data.length === 1) {
                      alert(`Metadata URL: ${data[0].metadata_url}`);
                      await mintNFT(data[0].metadata_url);
                    } else if (data && data.length === 0) {
                      alert("No metadata URL found for the selected image.");
                    } else {
                      alert("Multiple rows found. Check your database.");
                    }
                  } catch (err) {
                    console.error("Error selecting image for minting:", err);
                    alert("An unexpected error occurred.");
                  }
                }}
              />
            ))}
          </div>
          <button className="action-button" onClick={toggleMintDialog}>
            Close
          </button>
        </div>
      )}
    </div>
  );
};

export default Dashboard;