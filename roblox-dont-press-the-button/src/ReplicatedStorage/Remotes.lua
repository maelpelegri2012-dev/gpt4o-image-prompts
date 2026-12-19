-- DON'T PRESS THE BUTTON
-- Remotes (ModuleScript, ReplicatedStorage)
-- Les canaux de communication entre les joueurs et le serveur.
-- Le serveur les crée, les joueurs les attendent.

local RunService = game:GetService("RunService")

local FOLDER_NAME = "RemoteEvents"
local EVENT_NAMES = {
	"BuyWithCoins", -- joueur -> serveur : acheter un objet avec des pièces
	"UseItem", -- joueur -> serveur : utiliser un objet
	"Notify", -- serveur -> joueur : petit message à l'écran
}

local Remotes = {}

if not RunService:IsClient() then
	local folder = script.Parent:FindFirstChild(FOLDER_NAME)
	if not folder then
		folder = Instance.new("Folder")
		folder.Name = FOLDER_NAME
		folder.Parent = script.Parent
	end

	for _, name in ipairs(EVENT_NAMES) do
		local remote = folder:FindFirstChild(name)
		if not remote then
			remote = Instance.new("RemoteEvent")
			remote.Name = name
			remote.Parent = folder
		end
		Remotes[name] = remote
	end
else
	local folder = script.Parent:WaitForChild(FOLDER_NAME)
	for _, name in ipairs(EVENT_NAMES) do
		Remotes[name] = folder:WaitForChild(name)
	end
end

return Remotes
