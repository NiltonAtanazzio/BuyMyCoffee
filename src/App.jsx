import "./App.css";
import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, CONTRACT_ABI } from "./contract";

function App() {
  const [account, setAccount] = useState(null);
  const [loading, setLoading] = useState(false);
  const [tips, setTips] = useState([]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [amount, setAmount] = useState("");
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [wallets, setWallets] = useState([]);

  // =========================
  // Conectar carteira
  // =========================
  async function connectWallet(provider) {
    try {
      const accounts = await provider.request({
        method: "eth_requestAccounts",
      });

      setSelectedProvider(provider);
      setAccount(accounts[0]);
    } catch (error) {
      console.error(error);
    }
  }

  // =========================
  // Instância do contrato
  // =========================
  async function getContract(withSigner = false) {
    if (!selectedProvider) {
      throw new Error("Nenhuma carteira selecionada");
    }

    const provider = new ethers.BrowserProvider(selectedProvider);
    const signer = withSigner ? await provider.getSigner() : null;

    return new ethers.Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      signer || provider
    );
  }

  // =========================
  // Enviar gorjeta
  // =========================
  async function sendTip(e) {
    e.preventDefault();

    if (!amount || !name || !message) {
      alert("Preencha todos os campos");
      return;
    }

    try {
      setLoading(true);

      const contract = await getContract(true);

      const tx = await contract.sendTip(name, message, {
        value: ethers.parseEther(amount),
      });

      await tx.wait();

      alert("☕ Gorjeta enviada com sucesso!");

      setName("");
      setMessage("");
      setAmount("");
    } catch (error) {
      console.error(error);
      alert("Erro ao enviar gorjeta");
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // Carregar gorjetas
  // =========================
  async function loadTips(provider) {
    const contract = new ethers.Contract(
      CONTRACT_ADDRESS,
      CONTRACT_ABI,
      provider
    );

    const count = await contract.getTipsCount();
    const tips = [];

    for (let i = 0; i < count; i++) {
      const tip = await contract.tips(i);
      tips.push(tip);
    }

    return tips;
  }

  // =========================
  // Escutar eventos
  // =========================
  useEffect(() => {
    if (!selectedProvider) return;

    let contract;
    let isMounted = true;

    const init = async () => {
      try {
        const provider = new ethers.BrowserProvider(selectedProvider);

        contract = new ethers.Contract(
          CONTRACT_ADDRESS,
          CONTRACT_ABI,
          provider
        );

        const loadedTips = await loadTips(provider);

        if (isMounted) {
          setTips(loadedTips);
        }

        contract.on("NewTip", (from, amount, name, message) => {
          if (!isMounted) return;

          setTips((prev) => [...prev, { from, amount, name, message }]);
        });
      } catch (error) {
        console.error("Erro ao inicializar contrato:", error);
      }
    };

    init();

    return () => {
      isMounted = false;

      if (contract) {
        contract.removeAllListeners("NewTip");
      }
    };
  }, [selectedProvider]);

  useEffect(() => {
    function handleAnnounce(event) {
      setWallets((prev) => {
        const exists = prev.some((w) => w.info.uuid === event.detail.info.uuid);
        return exists ? prev : [...prev, event.detail];
      });
    }

    window.addEventListener("eip6963:announceProvider", handleAnnounce);

    window.dispatchEvent(new Event("eip6963:requestProvider"));

    return () => {
      window.removeEventListener("eip6963:announceProvider", handleAnnounce);
    };
  }, []);

  // =========================
  // UI
  // =========================
  return (
    <div className="container">
      <h1>☕ Buy Me a Coffee</h1>

      <p className="description">
        O <strong>Buy My a Coffee</strong> é uma aplicação Web3 que permite
        apoiar criadores de conteúdo através de pequenas gorjetas em Ethereum.
        As transações são feitas diretamente pela blockchain, sem
        intermediários, garantindo transparência, segurança e descentralização.
      </p>

      <div className="wallet">
        {!account ? (
          <div className="wallet-list">
            {wallets.map((wallet) => (
              <button
                key={wallet.info.uuid}
                onClick={() => connectWallet(wallet.provider)}
              >
                Conectar {wallet.info.name}
              </button>
            ))}
          </div>
        ) : (
          <p>Conectado: {account}</p>
        )}
      </div>

      <hr />

      <h2>Enviar Gorjeta</h2>

      <form onSubmit={sendTip}>
        <input
          type="text"
          placeholder="Seu nome"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <textarea
          placeholder="Mensagem"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />

        <input
          type="text"
          placeholder="Valor em ETH (ex: 0.001)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />

        <button type="submit" disabled={loading}>
          {loading ? "Enviando..." : "Enviar ☕"}
        </button>
      </form>

      <hr />

      <h2>Gorjetas</h2>

      {tips.length === 0 && <p>Nenhuma gorjeta ainda</p>}

      {tips.map((tip, index) => (
        <div className="card" key={index}>
          <strong>{tip.name}</strong>
          <p>{tip.message}</p>
          <p className="amount">💰 {ethers.formatEther(tip.amount)} ETH</p>
        </div>
      ))}
      <footer className="footer">
        <p>
          ☕ Desenvolvido como projeto Web3 para estudo de Solidity, Ethers.js e
          integração com MetaMask.
        </p>
        <p>© {new Date().getFullYear()} •© Buy Me a Coffee DApp - Atanasio</p>
      </footer>
    </div>
  );
}

export default App;
