import React, { useEffect, useState } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    Alert,
    StatusBar,
    Keyboard,
    Modal,
    SafeAreaView
} from 'react-native';

import {
    SQLiteProvider,
    useSQLiteContext
} from 'expo-sqlite';

const h = React.createElement;

async function initDatabase(db) {
    await db.execAsync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0
    );
  `);
}

function TodoApp() {
    const db = useSQLiteContext();

    const [tasks, setTasks] = useState([]);
    const [taskName, setTaskName] = useState('');
    const [editId, setEditId] = useState(null);
    const [editName, setEditName] = useState('');
    const [modalVisible, setModalVisible] = useState(false);

    async function loadTasks() {
        try {
            const result = await db.getAllAsync(
                'SELECT * FROM tasks ORDER BY id DESC'
            );
            setTasks(result);
        } catch (error) {
            Alert.alert('Lỗi', String(error));
        }
    }

    useEffect(() => {
        loadTasks();
    }, [db]);

    async function addTask() {
        const name = taskName.trim();

        if (!name) {
            Alert.alert('Thông báo', 'Vui lòng nhập công việc!');
            return;
        }

        try {
            await db.runAsync(
                'INSERT INTO tasks (title) VALUES (?)',
                name
            );
            setTaskName('');
            Keyboard.dismiss();
            await loadTasks();
        } catch (error) {
            Alert.alert('Lỗi thêm', String(error));
        }
    }

    async function toggleTask(task) {
        try {
            await db.runAsync(
                'UPDATE tasks SET completed = ? WHERE id = ?',
                task.completed === 1 ? 0 : 1,
                task.id
            );
            await loadTasks();
        } catch (error) {
            Alert.alert('Lỗi cập nhật', String(error));
        }
    }

    function openEdit(task) {
        setEditId(task.id);
        setEditName(task.title);
        setModalVisible(true);
    }

    async function saveEdit() {
        const name = editName.trim();

        if (!name) {
            Alert.alert('Thông báo', 'Tên công việc không được trống!');
            return;
        }

        try {
            await db.runAsync(
                'UPDATE tasks SET title = ? WHERE id = ?',
                name,
                editId
            );
            setModalVisible(false);
            setEditId(null);
            setEditName('');
            Keyboard.dismiss();
            await loadTasks();
        } catch (error) {
            Alert.alert('Lỗi sửa', String(error));
        }
    }

    function deleteTask(id) {
        Alert.alert('Xác nhận', 'Bạn có chắc muốn xóa công việc này?', [{
                text: 'Hủy',
                style: 'cancel'
            },
            {
                text: 'Xóa',
                style: 'destructive',
                onPress: async() => {
                    try {
                        await db.runAsync(
                            'DELETE FROM tasks WHERE id = ?',
                            id
                        );
                        await loadTasks();
                    } catch (error) {
                        Alert.alert('Lỗi xóa', String(error));
                    }
                }
            }
        ]);
    }

    const completedCount = tasks.filter(
        item => item.completed === 1
    ).length;

    const pendingCount = tasks.length - completedCount;

    function renderTask({ item }) {
        const done = item.completed === 1;

        return h(
            View, { style: styles.taskItem },

            h(
                TouchableOpacity, {
                    style: styles.taskContent,
                    onPress: () => toggleTask(item)
                },

                h(
                    View, {
                        style: [
                            styles.checkbox,
                            done && styles.checkboxDone
                        ]
                    },
                    h(Text, { style: styles.buttonText }, done ? '✓' : '')
                ),

                h(
                    Text, {
                        style: [
                            styles.taskText,
                            done && styles.taskCompleted
                        ]
                    },
                    item.title
                )
            ),

            h(
                TouchableOpacity, {
                    style: styles.editButton,
                    onPress: () => openEdit(item)
                },
                h(Text, { style: styles.buttonText }, 'Sửa')
            ),

            h(
                TouchableOpacity, {
                    style: styles.deleteButton,
                    onPress: () => deleteTask(item.id)
                },
                h(Text, { style: styles.buttonText }, 'Xóa')
            )
        );
    }

    function statBox(number, label) {
        return h(
            View, { style: styles.statBox },
            h(Text, { style: styles.statNumber }, number),
            h(Text, { style: styles.statLabel }, label)
        );
    }

    return h(
        SafeAreaView, { style: styles.container },

        h(StatusBar, {
            backgroundColor: '#2563EB',
            barStyle: 'light-content'
        }),

        h(
            View, { style: styles.header },
            h(Text, { style: styles.headerTitle }, 'QUẢN LÝ CÔNG VIỆC'),
            h(Text, { style: styles.subtitle }, 'Lưu trữ dữ liệu SQLite')
        ),

        h(
            View, { style: styles.statistics },
            statBox(tasks.length, 'Tổng số'),
            statBox(completedCount, 'Hoàn thành'),
            statBox(pendingCount, 'Chưa xong')
        ),

        h(
            View, { style: styles.inputArea },

            h(TextInput, {
                style: styles.input,
                placeholder: 'Nhập công việc mới...',
                value: taskName,
                onChangeText: setTaskName,
                onSubmitEditing: addTask
            }),

            h(
                TouchableOpacity, { style: styles.addButton, onPress: addTask },
                h(Text, { style: styles.buttonText }, '+ Thêm')
            )
        ),

        h(
            Text, { style: styles.sectionTitle },
            'DANH SÁCH CÔNG VIỆC'
        ),

        h(FlatList, {
            data: tasks,
            keyExtractor: item => String(item.id),
            renderItem: renderTask,
            contentContainerStyle: styles.list,
            keyboardShouldPersistTaps: 'handled',
            ListEmptyComponent: h(
                Text, { style: styles.emptyText },
                'Chưa có công việc nào!'
            )
        }),

        h(
            Modal, {
                visible: modalVisible,
                transparent: true,
                animationType: 'fade',
                onRequestClose: () => setModalVisible(false)
            },

            h(
                View, { style: styles.modalBackground },

                h(
                    View, { style: styles.modalBox },

                    h(Text, { style: styles.modalTitle }, 'SỬA CÔNG VIỆC'),

                    h(TextInput, {
                        style: styles.editInput,
                        value: editName,
                        onChangeText: setEditName,
                        placeholder: 'Nhập tên công việc'
                    }),

                    h(
                        View, { style: styles.modalActions },

                        h(
                            TouchableOpacity, {
                                style: styles.cancelButton,
                                onPress: () => setModalVisible(false)
                            },
                            h(Text, { style: styles.buttonText }, 'Hủy')
                        ),

                        h(
                            TouchableOpacity, { style: styles.saveButton, onPress: saveEdit },
                            h(Text, { style: styles.buttonText }, 'Lưu')
                        )
                    )
                )
            )
        )
    );
}

export default function App() {
    return h(
        SQLiteProvider, {
            databaseName: 'quanlycongviec.db',
            onInit: initDatabase
        },
        h(TodoApp)
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F1F5F9'
    },
    header: {
        backgroundColor: '#2563EB',
        paddingVertical: 24,
        alignItems: 'center'
    },
    headerTitle: {
        color: '#FFFFFF',
        fontSize: 23,
        fontWeight: 'bold'
    },
    subtitle: {
        color: '#DBEAFE',
        marginTop: 6
    },
    statistics: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        margin: 15
    },
    statBox: {
        backgroundColor: '#FFFFFF',
        width: '30%',
        paddingVertical: 15,
        borderRadius: 12,
        alignItems: 'center',
        elevation: 3
    },
    statNumber: {
        fontSize: 25,
        fontWeight: 'bold',
        color: '#2563EB'
    },
    statLabel: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 5
    },
    inputArea: {
        flexDirection: 'row',
        marginHorizontal: 15,
        marginBottom: 20,
        gap: 8
    },
    input: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 12,
        fontSize: 15
    },
    addButton: {
        backgroundColor: '#2563EB',
        paddingHorizontal: 15,
        borderRadius: 10,
        justifyContent: 'center'
    },
    buttonText: {
        color: '#FFFFFF',
        fontWeight: 'bold'
    },
    sectionTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#1E293B',
        marginHorizontal: 15,
        marginBottom: 10
    },
    list: {
        paddingHorizontal: 15,
        paddingBottom: 30
    },
    taskItem: {
        backgroundColor: '#FFFFFF',
        padding: 14,
        borderRadius: 12,
        marginBottom: 10,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 2
    },
    taskContent: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center'
    },
    checkbox: {
        width: 23,
        height: 23,
        borderWidth: 2,
        borderColor: '#2563EB',
        borderRadius: 6,
        marginRight: 10,
        alignItems: 'center',
        justifyContent: 'center'
    },
    checkboxDone: {
        backgroundColor: '#2563EB'
    },
    taskText: {
        flex: 1,
        fontSize: 15,
        color: '#1E293B'
    },
    taskCompleted: {
        textDecorationLine: 'line-through',
        color: '#94A3B8'
    },
    editButton: {
        backgroundColor: '#F59E0B',
        padding: 8,
        borderRadius: 7,
        marginLeft: 5,
        marginRight: 5
    },
    deleteButton: {
        backgroundColor: '#EF4444',
        padding: 8,
        borderRadius: 7
    },
    emptyText: {
        textAlign: 'center',
        color: '#64748B',
        marginTop: 40
    },
    modalBackground: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        padding: 25
    },
    modalBox: {
        backgroundColor: '#FFFFFF',
        padding: 20,
        borderRadius: 15
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        textAlign: 'center',
        marginBottom: 20
    },
    editInput: {
        borderWidth: 1,
        borderColor: '#CBD5E1',
        borderRadius: 10,
        padding: 12,
        fontSize: 16
    },
    modalActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginTop: 15
    },
    cancelButton: {
        backgroundColor: '#64748B',
        padding: 12,
        borderRadius: 8,
        marginRight: 10
    },
    saveButton: {
        backgroundColor: '#2563EB',
        padding: 12,
        borderRadius: 8
    }
});