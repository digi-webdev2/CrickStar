import React from "react";
import { View, Text, FlatList, Image, StyleSheet } from "react-native";

const users = [
  {
    id: "1",
    username: "player1",
    name: "Virat Kohli",
    teamName: "RCB",
    matches: 120,
    bestScore: 183,
    wickets: 5,
    logo: "https://upload.wikimedia.org/wikipedia/en/4/4c/Royal_Challengers_Bangalore_Logo.svg",
  },
  {
    id: "2",
    username: "player2",
    name: "MS Dhoni",
    teamName: "CSK",
    matches: 220,
    bestScore: 120,
    wickets: 1,
    logo: "https://upload.wikimedia.org/wikipedia/en/2/2f/Chennai_Super_Kings_Logo.svg",
  },
  {
    id: "3",
    username: "player3",
    name: "Jasprit Bumrah",
    teamName: "MI",
    matches: 90,
    bestScore: 55,
    wickets: 150,
    logo: "https://upload.wikimedia.org/wikipedia/en/c/cd/Mumbai_Indians_Logo.svg",
  },
];

export default function UserList() {
  const renderItem = ({ user }) => (
    <View style={styles.row}>
      {/* Team Logo */}
      <Image source={{ uri: user.userData?.data?.TeamLogo }} style={styles.logo} />

      {/* Player Info */}
      <View style={styles.info}>
        <Text style={styles.name}>{user.userData?.data?.Name || user.userData?.UserName}</Text>
        <Text style={styles.sub}>
          {user.userData?.data?.TeamName || 'No team'} • @{user.userData?.UserName || 'No Username'}
        </Text>
      </View>

      {/* Stats */}
      <View style={styles.stats}>
        <Text style={styles.stat}>{formatStat(user.userData?.data?.TotalMatches)} M</Text>
        <Text style={styles.stat}>{formatStat(user.userData?.data?.BestScore)} B</Text>
        <Text style={styles.stat}>{formatStat(user.userData?.data?.WicketCount)} W</Text>
      </View>
    </View>
  );

  return (
    <FlatList
      data={users}
      renderItem={renderItem}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.container}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 10,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: "#1E1E2E",
    borderRadius: 12,
    marginHorizontal: 10,
  },
  logo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#fff",
  },
  info: {
    flex: 1,
    marginLeft: 10,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFD700",
  },
  sub: {
    fontSize: 12,
    color: "#ccc",
  },
  stats: {
    flexDirection: "row",
    gap: 12,
  },
  stat: {
    fontSize: 12,
    fontWeight: "500",
    color: "#fff",
  },
  separator: {
    height: 10,
  },
});
