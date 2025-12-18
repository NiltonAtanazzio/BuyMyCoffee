// SPDX-License-Identifier: MIT

pragma solidity ^0.8.20;

contract TipJar {

    // Dono do contrato
    address payable public owner;

    constructor() {
        owner = payable(msg.sender);
    }

    // Estrutura da gorjeta
    struct Tip {
        address from;
        uint amount;
        string name;
        string message;
        uint timestamp;
    }

    // Lista de gorjetas recebidas
    Tip[] public tips;

    // Evento para frontend
    event NewTip(address indexed from, uint amount, string name, string message);

    // Enviar gorjeta
    function sendTip(string memory _name, string memory _message) external payable {
        require(msg.value > 0, "Envie um valor maior que zero");

        tips.push(Tip({
            from: msg.sender,
            amount: msg.value,
            name: _name,
            message: _message,
            timestamp: block.timestamp
        }));

        emit NewTip(msg.sender, msg.value, _name, _message);
    }

    // Sacar gorjetas acumuladas
    function withdrawTips() external {
        require(msg.sender == owner, "Apenas o dono pode sacar");

        uint balance = address(this).balance;
        require(balance > 0, "Sem saldo para sacar");

        (bool success, ) = owner.call{value: balance}("");
        require(success, "Falha no saque");
    }

    // Consultar quantidade de tips
    function getTipsCount() external view returns (uint) {
        return tips.length;
    }
}