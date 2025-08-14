import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from "react-native";

export default function Categories({ quizCategories, selectedCategory, setSelectedCategory }) {
  const [expanded, setExpanded] = useState(false);
  const animation = useRef(new Animated.Value(0)).current;

  const categoriesArray = Object.values(quizCategories);

  const rowHeight = 60; // height for one row
  const itemsPerRow = 3;
  const totalRows = Math.ceil(categoriesArray.length / itemsPerRow);
  const collapsedRows = 1; // initially only 1 row visible

  const collapsedHeight = rowHeight * collapsedRows;
  const expandedHeight = rowHeight * totalRows;


    useEffect(() => {
        Animated.timing(animation, {
            toValue: expanded ? expandedHeight : collapsedHeight,
            duration: 300,
            useNativeDriver: false,
        }).start();
    }, [expanded, expandedHeight]);

    // const renderCategoryItem = ({item, index}) => (
    //     <TouchableOpacity
    //     style={styles.categoryItem}
    //     onPress={() =>
    //         setSelectedCategory(prev =>
    //         prev === item.Name ? null : item.Name
    //         )
    //     }

    //     >
    //     <View
    //         style={[
    //         styles.quizContainer,
    //         selectedCategory === item.Name && styles.selectedCategory,
    //         ]}
//         >
    //         <Icon name={getCategoryIcon(item.Name)} size={30} color="#FFFFFF" />
    //         <Text allowFontScaling={false} style={styles.categoryText}>
    //         {item.Name}
    //         </Text>
    //     </View>
    //     </TouchableOpacity>
    // );

  return (
    <View style={[ styles.container, { marginBottom: expanded ? -150 : -210 } ]}>
      {/* Title & View All in one row */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Select Playground</Text>
        {categoriesArray.length > itemsPerRow && (
          <TouchableOpacity onPress={() => setExpanded(!expanded)}>
            <Text style={styles.viewAllText}>
              {expanded ? "View Less" : "View More"}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Expandable Grid */}
      <Animated.View style={[styles.gridWrapper, { height: animation }]}>
        <View style={styles.grid}>
          {categoriesArray.map((cat) => (
            <TouchableOpacity 
                key={cat._id} 
                style={[styles.categoryBox , selectedCategory === cat.Name && styles.selectedCategory] }
                onPress={() =>
                    setSelectedCategory(prev =>
                    prev === cat.Name ? null : cat.Name
                    )
                }
            >
              <Text style={styles.categoryText}>{cat.Name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 15
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    color: "white"
  },
  viewAllText: {
    fontSize: 16,
    color: "white"
  },
  gridWrapper: {
    overflow: "hidden",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14, // for RN 0.71+, else use margin
  },
  categoryBox: {
    width: "30%", // roughly 3 per row
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    backdropFilter: 'blur(2px)',
    borderRadius: 7,
  },
  categoryText: {
    fontSize: 12,
    textAlign: "center",
    color: "white"
  },
  selectedCategory: {
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
});
