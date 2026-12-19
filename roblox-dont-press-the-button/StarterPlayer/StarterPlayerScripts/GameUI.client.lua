-- DON'T PRESS THE BUTTON
-- GameUI (Code 3)
-- Type : LocalScript (attention : PAS un Script normal)
-- Emplacement : StarterPlayer > StarterPlayerScripts
--
-- Affiche le titre, la catastrophe, un conseil, le compte à rebours et
-- les pièces. Fait aussi trembler la caméra pendant un séisme.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local player = Players.LocalPlayer
local gameState = ReplicatedStorage:WaitForChild("GameState")

local gui = Instance.new("ScreenGui")
gui.Name = "DisasterHUD"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

-- Bandeau principal
local panel = Instance.new("Frame")
panel.Name = "MainPanel"
panel.Size = UDim2.new(0, 380, 0, 128)
panel.Position = UDim2.new(0.5, -190, 0, 20)
panel.BackgroundColor3 = Color3.fromRGB(18, 20, 26)
panel.BackgroundTransparency = 0.08
panel.Parent = gui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 14)
corner.Parent = panel

local stroke = Instance.new("UIStroke")
stroke.Color = Color3.fromRGB(220, 40, 40)
stroke.Thickness = 2
stroke.Parent = panel

local function createLabel(name, positionY, height, color, font)
	local label = Instance.new("TextLabel")
	label.Name = name
	label.Size = UDim2.new(1, -20, 0, height)
	label.Position = UDim2.new(0, 10, 0, positionY)
	label.BackgroundTransparency = 1
	label.TextColor3 = color
	label.TextScaled = true
	label.Font = font
	label.Text = ""
	label.Parent = panel
	return label
end

local title = createLabel("Title", 8, 30, Color3.fromRGB(255, 55, 55), Enum.Font.GothamBlack)
title.Text = "DON'T PRESS THE BUTTON"

-- Message principal : catastrophe en cours, résultat de la manche...
local status = createLabel("Status", 40, 26, Color3.fromRGB(255, 255, 255), Enum.Font.GothamBold)

-- Conseil pour survivre
local hint = createLabel("Hint", 68, 18, Color3.fromRGB(185, 190, 200), Enum.Font.Gotham)

-- Compte à rebours
local timer = createLabel("Timer", 90, 30, Color3.fromRGB(255, 190, 60), Enum.Font.GothamBlack)

-- Pièces
local coins = Instance.new("TextLabel")
coins.Name = "Coins"
coins.Size = UDim2.new(0, 150, 0, 45)
coins.Position = UDim2.new(1, -165, 0, 140)
coins.BackgroundColor3 = Color3.fromRGB(18, 20, 26)
coins.TextColor3 = Color3.fromRGB(255, 210, 60)
coins.Text = "💰 0 COINS"
coins.TextScaled = true
coins.Font = Enum.Font.GothamBold
coins.Parent = gui

local coinsCorner = Instance.new("UICorner")
coinsCorner.CornerRadius = UDim.new(0, 10)
coinsCorner.Parent = coins

local coinsStroke = Instance.new("UIStroke")
coinsStroke.Color = Color3.fromRGB(220, 40, 40)
coinsStroke.Thickness = 1.5
coinsStroke.Parent = coins

--------------------------------------------------------------------
-- Mise à jour des textes (envoyés par RoundManager via des attributs)
--------------------------------------------------------------------
local function refreshStatus()
	status.Text = gameState:GetAttribute("Message") or ""
	hint.Text = gameState:GetAttribute("Hint") or ""
	timer.Text = gameState:GetAttribute("TimerText") or ""
end

gameState.AttributeChanged:Connect(refreshStatus)
refreshStatus()

--------------------------------------------------------------------
-- Pièces
--------------------------------------------------------------------
task.spawn(function()
	local stats = player:WaitForChild("leaderstats", 30)
	local value = stats and stats:WaitForChild("Coins", 30)
	if not value then
		return
	end

	local function updateCoins()
		coins.Text = "💰 " .. value.Value .. " COINS"
	end

	updateCoins()
	value:GetPropertyChangedSignal("Value"):Connect(updateCoins)
end)

--------------------------------------------------------------------
-- Tremblement de caméra pendant le séisme
--------------------------------------------------------------------
local NO_OFFSET = Vector3.new(0, 0, 0)

RunService.RenderStepped:Connect(function()
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	if not humanoid then
		return
	end

	if gameState:GetAttribute("Shaking") then
		humanoid.CameraOffset = Vector3.new(
			(math.random() - 0.5) * 0.8,
			(math.random() - 0.5) * 0.8,
			(math.random() - 0.5) * 0.8
		)
	elseif humanoid.CameraOffset ~= NO_OFFSET then
		humanoid.CameraOffset = NO_OFFSET
	end
end)
