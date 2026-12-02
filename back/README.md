# FuelCalc · Backend (API REST)

Diretório reservado para a futura API REST do **FuelCalc**.

O frontend (`../front`) já encapsula toda a persistência em [`FuelStorageService`](../front/src/app/services/fuel-storage.service.ts) usando `LocalStorage`, pronto para ser trocado por chamadas HTTP seguindo o contrato abaixo.

## Contrato REST previsto

### Veículos (`/api/vehicles`)
- `GET /api/vehicles` — lista todos os veículos cadastrados.
- `POST /api/vehicles` — cadastra um novo veículo.
- `PUT /api/vehicles/:id` — atualiza um veículo existente.
- `DELETE /api/vehicles/:id` — remove um veículo.

Payload (`VehiclePayload`):
```json
{
  "nome": "Carro Principal (Flex)",
  "tipoCombustivel": "FLEX",
  "mediaGasolina": 10,
  "mediaEtanol": 5
}
```
> Para `GASOLINA`, `ETANOL` ou `DIESEL`, enviar `"mediaUnica"` no lugar de `"mediaGasolina"` / `"mediaEtanol"`.

### Histórico de Cálculos (`/api/history`)
- `GET /api/history` — lista os registros salvos (ordenados do mais recente ao mais antigo).
- `POST /api/history` — salva um cálculo concluído.
- `DELETE /api/history/:id` — exclui um registro do histórico.
